--- Where the line at height y crosses the edges, sorted: inside is between each pair
local function crossingsAt(points, y)
    local crossings = {}
    for i, a in ipairs(points) do
        local b = points[i + 1] or points[1]
        if (a.y > y) ~= (b.y > y) then
            crossings[#crossings + 1] = a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y)
        end
    end
    table.sort(crossings)
    return crossings
end

local function boxCorners(center, size, rotation)
    local angle = math.rad(rotation or 0)
    local cos, sin = math.cos(angle), math.sin(angle)
    local corners = {}
    for i, side in ipairs({ { 0.5, 0.5 }, { -0.5, 0.5 }, { -0.5, -0.5 }, { 0.5, -0.5 } }) do
        local x, y = side[1] * size.x, side[2] * size.y
        corners[i] = vector3(center.x + x * cos - y * sin, center.y + x * sin + y * cos, center.z)
    end
    return corners
end

--- Turns one entry of a territory's `areas` into an ox_lib zone. Used on both sides, so the
--- server and the players always agree on who is inside.
--- @param area table circle: coords, radius | box: coords, size, rotation | free shape: points, thickness
--- @param options table|nil extra ox_lib zone fields such as onEnter
function CreateAreaZone(area, options)
    local data = {}
    for key, value in pairs(options or {}) do data[key] = value end

    if not area.points and not area.size then
        data.coords, data.radius = area.coords, area.radius
        return lib.zones.sphere(data)
    end

    local points = area.points or boxCorners(area.coords, area.size, area.rotation)
    assert(#points >= 3, 'SY_Territories: a free shape in Config.Territories needs 3 or more points')
    data.points = points
    data.thickness = area.size and area.size.z or area.thickness or 200.0
    -- ox_lib's own check does not use the full thickness, so players could be out while inside the walls
    data.contains = function(self, coords, updateDistance)
        if updateDistance then self.distance = #(self.coords - coords) end
        if math.abs(coords.z - self.polygon[1].z) > self.thickness / 2 then return false end

        local inside = false
        for _, x in ipairs(crossingsAt(points, coords.y)) do
            if x > coords.x then inside = not inside end
        end
        return inside
    end
    return lib.zones.poly(data)
end

--- Slices a free shape into flat strips, because the GTA map can only draw circles and boxes
--- @param points vector3[]
--- @return { x: number, y: number, width: number, height: number }[]
function GetPolygonStrips(points)
    local minY, maxY = math.huge, -math.huge
    for _, point in ipairs(points) do
        minY, maxY = math.min(minY, point.y), math.max(maxY, point.y)
    end

    local strips, count = {}, 32
    local height = (maxY - minY) / count
    for i = 1, count do
        local y = minY + (i - 0.5) * height
        local crossings = crossingsAt(points, y)
        for j = 1, #crossings - 1, 2 do
            local left, right = crossings[j], crossings[j + 1]
            strips[#strips + 1] = { x = (left + right) / 2, y = y, width = right - left, height = height }
        end
    end
    return strips
end
