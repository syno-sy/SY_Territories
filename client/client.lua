local Territories = {}
local currentZone = nil
local lastZone = nil
local lastInfluence = nil
local lastGang = nil
local currentFight = nil
local lastState = nil
local TerritoryBlips = {} -- zone name -> blip handles
local AreaZones = {} -- zone name -> ox_lib zones
local warZones = {} -- zone name -> ox_lib zones

local Config = Config
local TerritoriesConfig = Config.Territories
local GangsConfig = Config.Gangs
local BlipColorIDs = Config.BlipColorIDs


local Wait = Wait
local CreateThread = CreateThread
local DrawMarker = DrawMarker
local DrawPoly = DrawPoly
local AddBlipForRadius = AddBlipForRadius
local AddBlipForArea = AddBlipForArea
local SetBlipRotation = SetBlipRotation
local SetBlipColour = SetBlipColour
local SetBlipAlpha = SetBlipAlpha
local SetBlipHighDetail = SetBlipHighDetail

local floor = math.floor
local string_format = string.format

-- =============================
-- SYNC TERRITORIES FROM SERVER
-- =============================
RegisterNetEvent("SY_Territories:sync", function(data)
    Territories = data
    RefreshTerritoryBlips()
end)

-- =============================
-- GLOBAL WAR ZONE DRAWING
-- =============================
local function drawSphere(area)
    DrawMarker(
        28,
        area.coords.x, area.coords.y, area.coords.z,
        0.0, 0.0, 0.0,
        0.0, 0.0, 0.0,
        area.radius, area.radius, area.radius,
        0, 120, 255, 60,
        false, false, 2, nil, nil, false
    )
end

-- GTA draws only one side of a triangle, so draw it both ways round
local function drawTriangle(ax, ay, az, bx, by, bz, cx, cy, cz)
    DrawPoly(ax, ay, az, bx, by, bz, cx, cy, cz, 0, 120, 255, 60)
    DrawPoly(cx, cy, cz, bx, by, bz, ax, ay, az, 0, 120, 255, 60)
end

local function drawWalls(area)
    local polygon, half = area.polygon, area.thickness / 2
    for i = 1, #polygon do
        local a, b = polygon[i], polygon[i + 1] or polygon[1]
        drawTriangle(a.x, a.y, a.z - half, b.x, b.y, b.z - half, a.x, a.y, a.z + half)
        drawTriangle(b.x, b.y, b.z - half, b.x, b.y, b.z + half, a.x, a.y, a.z + half)
    end
end

CreateThread(function()
    while true do
        if next(warZones) then
            for _, areas in pairs(warZones) do
                for _, area in ipairs(areas) do
                    if area.polygon then drawWalls(area) else drawSphere(area) end
                end
            end
            Wait(0)
        else
            Wait(500)
        end
    end
end)

RegisterNetEvent("SY_Territories:Client:CreateZoneGlob", function(zone)
    if Config.Glob == false then return end
    warZones[zone] = AreaZones[zone]
end)

RegisterNetEvent("SY_Territories:Client:RemoveZoneGlob", function(zone)
    warZones[zone] = nil
end)

-- Handlers above are ready: ask for the current owners and active wars
TriggerServerEvent("SY_Territories:requestSync")

-- =============================
-- ZONES
-- =============================
for zone, data in pairs(TerritoriesConfig) do
    local inside = 0 -- areas can overlap: the player is out only after leaving all of them
    AreaZones[zone] = {}
    for i, area in ipairs(data.areas or {}) do
        AreaZones[zone][i] = CreateAreaZone(area, {
            debug = Config.Debug,
            onEnter = function()
                inside = inside + 1
                currentZone = zone
            end,
            onExit = function()
                inside = inside - 1
                if inside == 0 and currentZone == zone then
                    currentZone = nil
                    currentFight = nil
                end
            end
        })
    end
end

-- =============================
-- HUD LOOP
-- =============================
CreateThread(function()
    while true do
        local waitTime = 1000

        local zone = currentZone
        if zone then
            local terr = Territories[zone]
            if terr then
                local terrConfig = TerritoriesConfig[zone]
                if terrConfig then
                    local zoneLabel = terrConfig.label
                    local gangData = GangsConfig[terr.gang]
                    local uiData = {
                        zone = zoneLabel,
                        gang = gangData and gangData.label or "Unknown",
                        influence = terr.influence,
                        gangColor = GetGangColorCode(terr.gang),
                        holdOnly = gangData and gangData.holdOnly or false
                    }

                    if currentFight then
                        -- War UI
                        HideInfluenceUi()

                        if lastZone ~= zone or lastGang ~= terr.gang or lastInfluence ~= terr.influence or lastState ~= "war" then
                            ShowWarUI(true, uiData)

                            lastZone = zone
                            lastGang = terr.gang
                            lastInfluence = terr.influence
                            lastState = "war"
                        end

                        waitTime = 250
                    else
                        ShowWarUI(false, nil)

                        if lastZone ~= zone or lastGang ~= terr.gang or lastInfluence ~= terr.influence or lastState ~= "influence" then
                            ShowInfluenceUi(uiData)

                            lastZone = zone
                            lastGang = terr.gang
                            lastInfluence = terr.influence
                            lastState = "influence"
                        end

                        waitTime = 500
                    end
                end
            end
        else
            if lastZone ~= nil then
                ShowWarUI(false, nil)
                HideInfluenceUi()
                lastZone = nil
                lastGang = nil
                lastInfluence = nil
                lastState = nil
            end
        end

        Wait(waitTime)
    end
end)

-- =============================
-- GANG COLOR HELPER
-- =============================
function GetGangColorCode(gang)
    local gangConfig = GangsConfig[gang]
    if gangConfig and gangConfig.color then
        local r, g, b = RGBHelper.RGB(gangConfig.color)
        return string_format("%d, %d, %d", r, g, b)
    end
    return "255, 255, 255"
end

-- =============================
-- ZONE FIGHT UPDATE EVENT
-- =============================
RegisterNetEvent("SY_Territories:zoneFightUpdate", function(zone, data)
    -- The admin who started the war sees the countdown from anywhere
    if currentZone == zone or data.startedBy == cache.serverId then
        ShowWarCountdown(data.timer.countdown, TerritoriesConfig[zone].label, data.gangs)
    end

    if currentZone ~= zone then return end

    currentFight = data

    if data.timer then
        SendNUIMessage({
            action = 'setTimerData',
            data = data.timer
        })
    end

    if data.gangs then
        SendNUIMessage({
            action = 'setGangStatus',
            data = data.gangs
        })
    end
end)

-- =============================
-- ZONE FIGHT END EVENT
-- =============================
RegisterNetEvent("SY_Territories:zoneFightEnd", function(zone)
    if currentZone == zone then
        currentFight = nil
        ShowWarUI(false, nil)
        ShowWarCountdown(nil)
    end
end)

-- =============================
-- REFRESH BLIPS FUNCTION
-- =============================
local function createZoneBlips(areas)
    local handles = {}
    local function add(handle, rotation)
        if handle == 0 then return end
        if rotation then SetBlipRotation(handle, floor(rotation + 0.5)) end
        SetBlipHighDetail(handle, true)
        handles[#handles + 1] = handle
    end

    for _, area in ipairs(areas) do
        local coords = area.coords
        if area.points then
            for _, strip in ipairs(GetPolygonStrips(area.points)) do
                add(AddBlipForArea(strip.x, strip.y, area.points[1].z, strip.width, strip.height), 0)
            end
        elseif area.size then
            add(AddBlipForArea(coords.x, coords.y, coords.z, area.size.x, area.size.y), area.rotation or 0)
        else
            add(AddBlipForRadius(coords.x, coords.y, coords.z, area.radius + 0.0))
        end
    end
    return handles
end

function RefreshTerritoryBlips()
    for zoneName, terrData in pairs(Territories) do
        local config = TerritoriesConfig[zoneName]
        if config and config.areas then
            local gangData = GangsConfig[terrData.gang]
            local colorName = gangData and gangData.color or "red"
            local gangColorID = BlipColorIDs[colorName] or 1
            local blipAlpha = floor(terrData.influence or 0)

            TerritoryBlips[zoneName] = TerritoryBlips[zoneName] or createZoneBlips(config.areas)
            for _, handle in ipairs(TerritoryBlips[zoneName]) do
                SetBlipColour(handle, gangColorID)
                SetBlipAlpha(handle, blipAlpha)
            end
        end
    end
end

-- =============================
-- CLIENT EXPORTS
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
--- @return table|nil
exports('GetZoneData', function(zoneName)
    return Territories[zoneName]
end)

--- Returns table of all zones and their data
exports('GetAllZones', function()
    return Territories
end)
