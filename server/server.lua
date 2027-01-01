local Territories = {}
local ZonePlayers = {}
local ZoneFights = {}

local Config = Config
local pairs = pairs
local math_floor = math.floor
local math_max = math.max
local math_min = math.min
local math_ceil = math.ceil
local Wait = Wait
local CreateThread = CreateThread
local TriggerClientEvent = TriggerClientEvent
local AddEventHandler = AddEventHandler
local GetPlayerPed = GetPlayerPed
local GetEntityCoords = GetEntityCoords
local GetCurrentResourceName = GetCurrentResourceName

local oxmysql = exports.oxmysql

local function fetch(query, params, cb)
    return oxmysql:fetch(query, params, cb)
end

local function insert(query, params, cb)
    return oxmysql:insert(query, params, cb)
end

local function execute(query, params, cb)
    return oxmysql:execute(query, params, cb)
end


function GetZoneLabel(zone)
    local territory = Config.Territories[zone]
    return territory and territory.label or zone
end

--- Hold-only gangs such as police own zones at the start but never fight for them
local function CanFight(gang)
    local config = Config.Gangs[gang]
    return config ~= nil and not config.holdOnly
end

--- Single write path for zone ownership: validates, clamps, saves and syncs only on change
--- @return boolean
local function SetTerritory(zone, gang, influence)
    local terr = Territories[zone]
    if not terr or not Config.Gangs[gang] then return false end

    influence = math_max(0, math_min(100, influence))
    if terr.gang == gang and terr.influence == influence then return true end

    terr.gang = gang
    terr.influence = influence
    execute(
        "UPDATE territories SET gang = ?, influence = ? WHERE name = ?",
        { gang, influence, zone }
    )
    TriggerClientEvent("SY_Territories:sync", -1, Territories)
    return true
end

-- =============================
-- LOAD TERRITORIES
-- =============================
CreateThread(function()
    for name, data in pairs(Config.Territories) do
        fetch(
            "SELECT * FROM territories WHERE name = ?",
            { name },
            function(result)
                if result and result[1] then
                    Territories[name] = {
                        gang = result[1].gang,
                        influence = result[1].influence
                    }
                else
                    Territories[name] = {
                        gang = data.defaultGang,
                        influence = data.influence
                    }

                    insert(
                        "INSERT INTO territories (name, gang, influence) VALUES (?, ?, ?)",
                        { name, data.defaultGang, data.influence }
                    )
                end

                TriggerClientEvent("SY_Territories:sync", -1, Territories)
            end
        )
    end
end)

-- =============================
-- SYNC JOINING PLAYERS
-- =============================
RegisterNetEvent("SY_Territories:requestSync", function()
    local src = source
    TriggerClientEvent("SY_Territories:sync", src, Territories)
    for zone in pairs(ZoneFights) do
        TriggerClientEvent("SY_Territories:Client:CreateZoneGlob", src, zone)
    end
end)

-- =============================
-- PLAYERS IN ZONES
-- =============================

--- Rebuild a fight's fighters from who is in the zone. Dead players stay out until they leave it.
local function UpdateFighters(zone)
    local fight = ZoneFights[zone]
    local players = ZonePlayers[zone] or {}

    for src in pairs(fight.dead) do
        if not players[src] then fight.dead[src] = nil end
    end

    fight.alive = {}
    fight.attackerCount, fight.defenderCount = 0, 0
    for src, gang in pairs(players) do
        if not fight.dead[src] then
            if gang == fight.attackerGang then
                fight.alive[src] = gang
                fight.attackerCount = fight.attackerCount + 1
            elseif gang == fight.defenderGang then
                fight.alive[src] = gang
                fight.defenderCount = fight.defenderCount + 1
            end
        end
    end

    fight.maxAttacker = math_max(fight.maxAttacker, fight.attackerCount)
    fight.maxDefender = math_max(fight.maxDefender, fight.defenderCount)
end

local AreaZones = {} -- zone name -> ox_lib zones
for zone, territory in pairs(Config.Territories) do
    AreaZones[zone] = {}
    for i, area in ipairs(territory.areas or {}) do
        AreaZones[zone][i] = CreateAreaZone(area)
    end
end

local function IsInTerritory(coords, zone)
    for _, area in ipairs(AreaZones[zone]) do
        if area:contains(coords) then return true end
    end
    return false
end

-- Positions and gangs are read on the server, so clients cannot fake them
-- and disconnects or gang changes need no extra handling.
local function ScanZones()
    local zonePlayers = {}
    for zone in pairs(Config.Territories) do
        zonePlayers[zone] = {}
    end

    for _, playerId in ipairs(GetPlayers()) do
        local src = tonumber(playerId)
        local ped = GetPlayerPed(src)
        if ped ~= 0 then
            local coords = GetEntityCoords(ped)
            for zone in pairs(Config.Territories) do
                if IsInTerritory(coords, zone) then
                    zonePlayers[zone][src] = GetCorePlayerGang(src)
                end
            end
        end
    end

    ZonePlayers = zonePlayers
    for zone in pairs(ZoneFights) do
        UpdateFighters(zone)
    end
end

CreateThread(function()
    while true do
        ScanZones()
        Wait(1000)
    end
end)

-- =============================
-- INFLUENCE TICK
-- =============================


--- @return string|nil fighting gang with the most players, nil when empty or tied
local function GetDominantGang(players)
    local gangCount = {}
    for _, gang in pairs(players) do
        if CanFight(gang) then
            gangCount[gang] = (gangCount[gang] or 0) + 1
        end
    end

    local dominantGang, maxCount = nil, 0
    for gang, count in pairs(gangCount) do
        if count > maxCount then
            dominantGang, maxCount = gang, count
        elseif count == maxCount then
            dominantGang = nil
        end
    end
    return dominantGang
end

CreateThread(function()
    while true do
        Wait(Config.InfluenceTick)

        for zone, players in pairs(ZonePlayers) do
            local gang = GetDominantGang(players)
            local terr = Territories[zone]
            if gang and terr then
                if terr.gang == gang then
                    SetTerritory(zone, gang, terr.influence + (Config.InfluenceGain or 1))
                else
                    local influence = terr.influence - (Config.InfluenceLoss or 1)
                    -- the save also fails when the owner is no longer in Config.Gangs: hand the zone over
                    if influence <= 0 or not SetTerritory(zone, terr.gang, influence) then
                        SetTerritory(zone, gang, 1)
                    end
                end
            end
        end
    end
end)


-- =============================
-- START / END FIGHTS
-- =============================
local function SendZoneFightData(zone)
    local fight = ZoneFights[zone]
    if not fight then return end

    local minutes = math_floor(fight.timeLeft / 60)
    local seconds = fight.timeLeft % 60
    local defenderGangLabel = Config.Gangs[fight.defenderGang].label
    local attackerGangLabel = Config.Gangs[fight.attackerGang].label

    local gangsData = {
        {
            code = "defender",
            gang = defenderGangLabel,
            value = fight.defenderCount,
            max = fight.maxDefender
        },
        {
            code = "attacker",
            gang = attackerGangLabel,
            value = fight.attackerCount,
            max = fight.maxAttacker
        }
    }

    TriggerClientEvent("SY_Territories:zoneFightUpdate", -1, zone, {
        timer = {
            minutes = minutes,
            seconds = seconds,
            total = fight.maxTime,
            countdown = fight.countdown
        },
        gangs = gangsData,
        startedBy = fight.startedBy
    })
end

--- @param warMinutes number|nil defaults to Config.FightTime (seconds) or 12 minutes
--- @param startedBy number|nil player who also sees the countdown outside the zone
function StartZoneFight(zone, defenderGang, attackerGang, warMinutes, startedBy)
    if ZoneFights[zone] then return end
    TriggerClientEvent("SY_Territories:Client:CreateZoneGlob", -1, zone)

    local duration = warMinutes and math_ceil(warMinutes * 60) or Config.FightTime or 720
    local countdown = Config.WarCountdown or 0
    local fight = {
        countdown = countdown > 0 and countdown or nil, -- nil once the war timer runs
        startedBy = startedBy,
        timeLeft = duration,
        maxTime = duration,
        attackerGang = attackerGang,
        defenderGang = defenderGang,
        attackerCount = 0,
        defenderCount = 0,
        maxAttacker = 0,
        maxDefender = 0,
        alive = {},
        dead = {}
    }
    ZoneFights[zone] = fight
    UpdateFighters(zone)

    if fight.countdown then
        SY:ServerNotification('info', locale('msg_WarStarting', countdown, GetZoneLabel(zone)))
    end

    CreateThread(function()
        while fight.countdown do
            SendZoneFightData(zone)
            Wait(1000)
            if ZoneFights[zone] ~= fight then return end
            fight.countdown = fight.countdown > 1 and fight.countdown - 1 or nil
        end

        SY:ServerNotification('success', locale('msg_WarStarted', GetZoneLabel(zone)))
        SendZoneFightData(zone)
        while fight.timeLeft > 0 do
            Wait(1000)
            -- stopped, or replaced by a newer war in the same zone
            if ZoneFights[zone] ~= fight then return end
            fight.timeLeft = fight.timeLeft - 1
            SendZoneFightData(zone)
        end
        EndZoneFight(zone)
    end)
end

function EndZoneFight(zone)
    SY:ServerNotification('info', locale('msg_WarEnded', GetZoneLabel(zone)))
    TriggerClientEvent("SY_Territories:zoneFightEnd", -1, zone)
    TriggerClientEvent("SY_Territories:Client:RemoveZoneGlob", -1, zone)
    ZoneFights[zone] = nil
end

-- =============================
-- PLAYER DEATH IN ZONE
-- =============================
-- Server-only on purpose: as a net event, any client could mark others dead.
AddEventHandler("SY_Territories:Server:OnPlayerDead", function(src)
    for zone, fight in pairs(ZoneFights) do
        -- nobody is out before the war has started
        if fight.alive[src] and not fight.countdown then
            fight.dead[src] = fight.alive[src]
            UpdateFighters(zone)
            SendZoneFightData(zone)
        end
    end
end)

-- =============================
-- CREATE WAR EVENT
-- =============================
RegisterNetEvent("SY_Territories:createWar", function(zone, defenderGang, attackerGang, warTime)
    local src = source
    if not IsPlayerAceAllowed(src, 'command.createwar') then return end

    if not Config.Territories[zone] then
        SY:ServerNotification('error', locale('msg_InvalidZone', tostring(zone)), src)
        return
    end
    if ZoneFights[zone] then
        SY:ServerNotification('error', locale('msg_WarAlreadyActive', GetZoneLabel(zone)), src)
        return
    end
    for _, gang in ipairs({ tostring(defenderGang), tostring(attackerGang) }) do
        if not Config.Gangs[gang] then
            SY:ServerNotification('error', locale('msg_InvalidGang', gang), src)
            return
        end
        if not CanFight(gang) then
            SY:ServerNotification('error', locale('msg_GangCantFight', Config.Gangs[gang].label), src)
            return
        end
    end
    if defenderGang == attackerGang then
        SY:ServerNotification('error', locale('msg_SameGang'), src)
        return
    end
    if type(warTime) ~= 'number' or not (warTime > 0) then
        SY:ServerNotification('error', locale('msg_InvalidWarTime'), src)
        return
    end

    StartZoneFight(zone, defenderGang, attackerGang, warTime, src)
end)

-- =============================
-- CALLBACKS
-- =============================
lib.callback.register('SY_Territories:server:getGangs', function()
    local gangs = {}
    for _, gang in ipairs(GetCoreGangs()) do
        local config = Config.Gangs[gang.value]
        if not (config and config.holdOnly) then gangs[#gangs + 1] = gang end
    end
    return gangs
end)

-- =============================
-- COMMANDS
-- =============================
lib.addCommand('createwar', {
    help = 'Create a war in a territory zone',
    restricted = 'group.admin'
}, function(source)
    local result = lib.callback.await(
        'SY_Territories:client:openCreateWarUi',
        source
    )
    return result
end)

lib.addCommand('setterritory', {
    help = 'Set influence and gang of a specific zone',
    params = {
        {
            name = 'zone',
            type = 'string',
            help = 'The name of the zone to set',
        },
        {
            name = 'gang',
            type = 'string',
            help = 'The name of the gang to set',
        },
        {
            name = 'influence',
            type = 'number',
            help = 'The influence to set',
        },
    },
    restricted = 'group.admin'
}, function(source, args)
    if not Territories[args.zone] then
        SY:ServerNotification('error', locale('msg_InvalidZone', args.zone), source)
    elseif not SetTerritory(args.zone, args.gang, args.influence) then
        SY:ServerNotification('error', locale('msg_InvalidGang', args.gang), source)
    end
end)

lib.addCommand('stopwar', {
    help = 'Forcefully end a war in a specific zone',
    params = {
        {
            name = 'zone',
            type = 'string',
            help = 'The name of the zone to stop the war in',
        },
    },
    restricted = 'group.admin'
}, function(source, args)
    local zone = args.zone
    if ZoneFights[zone] then
        EndZoneFight(zone)
    else
        SY:ServerNotification('error', locale('msg_NoActiveWar', GetZoneLabel(zone)), source)
    end
end)

lib.addCommand('setinfuipos', {
    help = 'Set the influence UI position and size',
}, function(source)
    TriggerClientEvent('SY_Territories:client:setInfluenceUiPosition', source)
end)

lib.addCommand('setwaruipos', {
    help = 'Set the war UI position and size',
}, function(source)
    TriggerClientEvent('SY_Territories:client:setWarUiPosition', source)
end)


lib.addCommand('setwarglob', {
    help = 'Set the war Glob for zone',
    params = {
        {
            name = 'zone',
            type = 'string',
            help = 'The name of the zone to set',
        }
    },
    restricted = 'group.admin'
}, function(source, args)
    TriggerClientEvent("SY_Territories:Client:CreateZoneGlob", -1, args.zone)
end)
lib.addCommand('removewarglob', {
    help = 'Remove the war Glob for zone',
    params = {
        {
            name = 'zone',
            type = 'string',
            help = 'The name of the zone to set',
        }
    },
    restricted = 'group.admin'
}, function(source, args)
    TriggerClientEvent("SY_Territories:Client:RemoveZoneGlob", -1, args.zone)
end)
-- =============================
-- RESOURCE STOP HANDLER
-- =============================
AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        for zone, _ in pairs(ZoneFights) do
            EndZoneFight(zone)
        end
    end
end)

-- =============================
-- EXPORTS
-- =============================

--- Returns the gang name owning the zone
--- @param zoneName string
--- @return string|nil
exports('GetZoneOwner', function(zoneName)
    local terr = Territories[zoneName]
    return terr and terr.gang or nil
end)

--- Returns the influence of a zone
--- @param zoneName string
--- @return number
exports('GetZoneInfluence', function(zoneName)
    local terr = Territories[zoneName]
    return terr and terr.influence or 0
end)

--- Returns full data for a zone
--- @param zoneName string
--- @return table|nil  -- { gang: string, influence: number }
exports('GetZoneData', function(zoneName)
    return Territories[zoneName]
end)

--- Returns table of all zones and their data
--- @return table<string, { gang: string, influence: number }>
exports('GetAllZones', function()
    return Territories
end)

--- Returns table of zones owned by a given gang
--- @param gangName string
--- @return table<string, { gang: string, influence: number }>
exports('GetZonesByGang', function(gangName)
    local result = {}
    for zoneName, data in pairs(Territories) do
        if data.gang == gangName then
            result[zoneName] = data
        end
    end
    return result
end)

--- Check if a gang currently owns a zone
--- @param zoneName string
--- @param gangName string
--- @return boolean
exports('IsGangZoneOwner', function(zoneName, gangName)
    local terr = Territories[zoneName]
    return terr and terr.gang == gangName or false
end)

-- =============================
-- SERVER EXPORTS: FIGHT / WAR ACCESS
-- =============================

--- Returns table of all active fights
--- @return table<string, table>
exports('GetActiveFights', function()
    return ZoneFights
end)

--- Returns fight data for a single zone
--- @param zoneName string
--- @return table|nil
exports('GetZoneFight', function(zoneName)
    return ZoneFights[zoneName]
end)

--- Programmatically start a war (same as command/event)
--- @param zoneName string
--- @param defenderGang string
--- @param attackerGang string
--- @param warTimeMinutes number|nil
--- @return boolean
exports('StartZoneWar', function(zoneName, defenderGang, attackerGang, warTimeMinutes)
    if not Config.Territories[zoneName] then
        return false
    end
    if not CanFight(defenderGang) or not CanFight(attackerGang) then
        return false
    end
    if defenderGang == attackerGang or ZoneFights[zoneName] then
        return false
    end
    if warTimeMinutes and not (warTimeMinutes > 0) then
        return false
    end

    StartZoneFight(zoneName, defenderGang, attackerGang, warTimeMinutes)
    return true
end)

--- Programmatically stop a war
--- @param zoneName string
--- @return boolean
exports('StopZoneWar', function(zoneName)
    if not ZoneFights[zoneName] then
        return false
    end
    EndZoneFight(zoneName)
    return true
end)

-- =============================
-- SERVER EXPORTS: ADMIN / OVERRIDES
-- =============================

--- Manually set a zone's owner & influence
--- @param zoneName string
--- @param gangName string
--- @param influence number|nil
--- @return boolean
exports('SetZoneOwner', function(zoneName, gangName, influence)
    return SetTerritory(zoneName, gangName, influence or 50)
end)

--- Add or remove influence of a zone for a given gang.
--- The amount is always added to the zone's influence, so pass a negative amount to weaken a rival owner.
--- If the gang doesn't match current owner and influence hits <= 0, ownership flips (never to a hold-only gang).
--- @param zoneName string
--- @param gangName string
--- @param amount number (can be negative)
--- @return boolean
exports('AddZoneInfluence', function(zoneName, gangName, amount)
    local terr = Territories[zoneName]
    if not terr then return false end

    local influence = terr.influence + (amount or 0)
    if terr.gang == gangName then
        return SetTerritory(zoneName, gangName, math_max(1, influence))
    elseif influence <= 0 then
        return CanFight(gangName) and SetTerritory(zoneName, gangName, 1)
    end
    return SetTerritory(zoneName, terr.gang, influence)
end)
