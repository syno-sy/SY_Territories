SY = SY or {}
lib.locale(Config.Locale)
local Framework = Config and Config.Framework or 'qb'

local QBCore, QboxCore, ESX

if Framework == 'qb' then
    QBCore = exports['qb-core']:GetCoreObject()
elseif Framework == 'qbox' then
    QboxCore = exports['qb-core']:GetCoreObject()
elseif Framework == 'esx' then
    ESX = exports['es_extended']:getSharedObject()
end

-- =============================
-- CORE HELPERS
-- =============================

--- Get player's gang name (or "none")
--- @param src number
--- @return string
function GetCorePlayerGang(src)
    if Framework == 'qb' then
        local Player = QBCore and QBCore.Functions.GetPlayer(src)
        if Player and Player.PlayerData and Player.PlayerData.gang then
            return Player.PlayerData.gang.name
        end
    elseif Framework == 'qbox' then
        local Player = QboxCore and QboxCore.Functions.GetPlayer(src)
        if Player and Player.PlayerData and Player.PlayerData.gang then
            return Player.PlayerData.gang.name
        end
    elseif Framework == 'esx' then
        local xPlayer = ESX.GetPlayerFromId(src)
        if xPlayer and xPlayer.job and xPlayer.job.name then
            return xPlayer.job.name
        end
    end

    return "none"
end

--- Get configured gangs for UI
--- Returns array: { { value = "gangName", label = "Label" }, ... }
function GetCoreGangs()
    local Result = {}

    if Framework == 'qb' and QBCore then
        local Gangs = QBCore.Shared and QBCore.Shared.Gangs or exports['qb-core']:GetSharedGangs()
        if Gangs then
            for gangName, gangData in pairs(Gangs) do
                Result[#Result + 1] = {
                    value = gangName,
                    label = gangData.label,
                }
            end
            return Result
        end
    elseif Framework == 'qbox' and QboxCore then
        local Gangs = QboxCore.Shared and QboxCore.Shared.Gangs
        if Gangs then
            for gangName, gangData in pairs(Gangs) do
                Result[#Result + 1] = {
                    value = gangName,
                    label = gangData.label,
                }
            end
            return Result
        end
    end

    -- ESX has no built-in gangs
    if Config.Gangs then
        for gangName, gangData in pairs(Config.Gangs) do
            Result[#Result + 1] = {
                value = gangName,
                label = gangData.label,
            }
        end
    end

    return Result
end

-- =============================
-- PLAYER DEATH HOOKS
-- =============================

if Framework == 'qb' then
    RegisterNetEvent('hospital:server:SetLaststandStatus', function(bool)
        local src = source
        local Player = QBCore.Functions.GetPlayer(src)
        if Player then
            TriggerEvent("SY_Territories:Server:OnPlayerDead", src)
        end
    end)
end
if Framework == 'qbox' then
    RegisterNetEvent('hospital:server:SetLaststandStatus', function(bool)
        local src = source
        local Player = QboxCore.Functions.GetPlayer(src)
        if Player then
            TriggerEvent("SY_Territories:Server:OnPlayerDead", src)
        end
    end)
end

if Framework == 'esx' then
    RegisterNetEvent('esx:onPlayerDeath', function(data)
        TriggerEvent("SY_Territories:Server:OnPlayerDead", source)
    end)
end

-- =============================
-- SERVER NOTIFICATION WRAPPER
-- =============================

--- Server-side notification helper
--- Sends a client event that uses the client-side SY:ClientNotification
--- @param type      string|nil
--- @param message   string
--- @param src       number|nil
--- @param time      number|nil
--- @param title     string|nil
--- @param position  string|nil
function SY:ServerNotification(type, message, src, time, title, position)
    if not message or message == '' then return end

    local nType     = type or 'info'
    local nTime     = time or 5000
    local nTitle    = title or 'SY_Territories'
    local nPosition = position or 'middle-right'
    local target    = src or -1
    TriggerClientEvent('SY_Territories:client:notify', target, nType, message, nTime, nTitle, nPosition)
end
