Config = {}

--  ██████╗ ███████╗███╗   ██╗███████╗██████╗  █████╗ ██╗          ██████╗ ██████╗ ███╗   ██╗███████╗██╗ ██████╗
-- ██╔════╝ ██╔════╝████╗  ██║██╔════╝██╔══██╗██╔══██╗██║         ██╔════╝██╔═══██╗████╗  ██║██╔════╝██║██╔════╝
-- ██║  ███╗█████╗  ██╔██╗ ██║█████╗  ██████╔╝███████║██║         ██║     ██║   ██║██╔██╗ ██║█████╗  ██║██║  ███╗
-- ██║   ██║██╔══╝  ██║╚██╗██║██╔══╝  ██╔══██╗██╔══██║██║         ██║     ██║   ██║██║╚██╗██║██╔══╝  ██║██║   ██║
-- ╚██████╔╝███████╗██║ ╚████║███████╗██║  ██║██║  ██║███████╗    ╚██████╗╚██████╔╝██║ ╚████║██║     ██║╚██████╔╝
--  ╚═════╝ ╚══════╝╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝     ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝     ╚═╝ ╚═════╝

-- Language file to use from the locales folder: "en" loads locales/en.json
Config.Locale = "en"

-- Your framework: "esx", "qb", "qbox" or "standalone"
-- esx: a player's gang is their job name. qb and qbox: it is their gang name.
-- standalone: nobody has a gang until you add your own code to GetCorePlayerGang in modules/framework/server.lua
Config.Framework = "esx"

-- Show a blue border around a zone while it has a war: true or false
Config.Glob = true

-- Countdown before the war timer starts, in seconds. 0 starts the war right away.
Config.WarCountdown = 10

-- How often influence changes, in milliseconds (2000 = every 2 seconds)
Config.InfluenceTick = 2000

-- Influence (in %) the owner gets back each time, while they have the most players in the zone
Config.InfluenceGain = 1

-- Influence (in %) the owner loses each time, while another gang has the most players in the zone
-- At 0% that gang takes the zone. With 2000 and 1, going from 100% to 0% takes 200 seconds.
Config.InfluenceLoss = 1

-- Optional, remove the -- in front to use them:
-- Config.FightTime = 720 -- War length in seconds when another script starts a war without giving a time
-- Config.Debug = true    -- Draw the zone borders in the game, to check their position and size


--  ██████╗  █████╗ ███╗   ██╗ ██████╗      ██████╗ ██████╗ ███╗   ██╗███████╗██╗ ██████╗
-- ██╔════╝ ██╔══██╗████╗  ██║██╔════╝     ██╔════╝██╔═══██╗████╗  ██║██╔════╝██║██╔════╝
-- ██║  ███╗███████║██╔██╗ ██║██║  ███╗    ██║     ██║   ██║██╔██╗ ██║█████╗  ██║██║  ███╗
-- ██║   ██║██╔══██║██║╚██╗██║██║   ██║    ██║     ██║   ██║██║╚██╗██║██╔══╝  ██║██║   ██║
-- ╚██████╔╝██║  ██║██║ ╚████║╚██████╔╝    ╚██████╗╚██████╔╝██║ ╚████║██║     ██║╚██████╔╝
--  ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝      ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝     ╚═╝ ╚═════╝

-- Colour names for the gangs below, with the matching GTA map colour number
-- Normally you do not need to change this list
Config.BlipColorIDs = {
    white0            = 0,  -- White
    red               = 1,  -- Red
    green             = 2,  -- Green
    blue              = 3,  -- Blue
    white             = 4,  -- White
    yellow            = 5,  -- Yellow

    light_red         = 6,  -- Light Red
    violet            = 7,  -- Violet
    pink              = 8,  -- Pink
    light_orange      = 9,  -- Light Orange
    light_brown       = 10, -- Light Brown
    light_green       = 11, -- Light Green
    light_blue        = 12, -- Light Blue
    light_purple      = 13, -- Light Purple
    dark_purple       = 14, -- Dark Purple
    cyan              = 15, -- Cyan
    light_yellow      = 16, -- Light Yellow
    orange            = 17, -- Orange
    light_blue2       = 18, -- Light Blue
    dark_pink         = 19, -- Dark Pink
    dark_yellow       = 20, -- Dark Yellow
    dark_orange       = 21, -- Dark Orange
    light_gray        = 22, -- Light Gray
    light_pink        = 23, -- Light Pink
    lemon_green       = 24, -- Lemon Green
    forest_green      = 25, -- Forest Green
    electric_blue     = 26, -- Electric Blue
    bright_purple     = 27, -- Bright Purple
    dark_yellow2      = 28, -- Dark Yellow
    dark_blue         = 29, -- Dark Blue
    dark_cyan         = 30, -- Dark Cyan
    light_brown2      = 31, -- Light Brown
    light_blue3       = 32, -- Light Blue
    light_yellow2     = 33, -- Light Yellow
    light_pink2       = 34, -- Light Pink
    light_red2        = 35, -- Light Red
    beige             = 36, -- Beige
    white2            = 37, -- White
    blue2             = 38, -- Blue
    light_gray2       = 39, -- Light Gray
    dark_gray         = 40, -- Dark Gray
    pink_red          = 41, -- Pink Red
    blue3             = 42, -- Blue
    light_green2      = 43, -- Light Green
    light_orange2     = 44, -- Light Orange
    white3            = 45, -- White
    gold              = 46, -- Gold
    orange2           = 47, -- Orange
    brilliant_rose    = 48, -- Brilliant Rose
    red2              = 49, -- Red
    medium_purple     = 50, -- Medium Purple
    salmon            = 51, -- Salmon
    dark_green        = 52, -- Dark Green
    blizzard_blue     = 53, -- Blizzard Blue
    oracle_blue       = 54, -- Oracle Blue
    silver            = 55, -- Silver
    brown             = 56, -- Brown
    blue4             = 57, -- Blue
    east_bay          = 58, -- East Bay
    red3              = 59, -- Red
    yellow_orange     = 60, -- Yellow Orange
    mulberry_pink     = 61, -- Mulberry Pink
    alto_gray         = 62, -- Alto Gray
    jelly_bean_blue   = 63, -- Jelly Bean Blue
    dark_orange2      = 64, -- Dark Orange
    mamba             = 65, -- Mamba
    yellow_orange2    = 66, -- Yellow Orange
    blue5             = 67, -- Blue
    blue6             = 68, -- Blue
    green2            = 69, -- Green
    yellow_orange3    = 70, -- Yellow Orange
    yellow_orange4    = 71, -- Yellow Orange
    transparent_black = 72, -- Transparent Black
    yellow_orange5    = 73, -- Yellow Orange
    blue7             = 74, -- Blue
    red4              = 75, -- Red
    deep_red          = 76, -- Deep Red
    blue8             = 77, -- Blue
    oracle_blue2      = 78, -- Oracle Blue
    transparent_red   = 79, -- Transparent Red
    transparent_blue  = 80, -- Transparent Blue
    orange3           = 81, -- Orange
    light_green3      = 82, -- Light Green
    purple            = 83, -- Purple
    blue9             = 84, -- Blue
    white4            = 85, -- white-ish
}

-- All gangs that can own a zone
-- ["name"]: must be exactly the job name (esx) or gang name (qb, qbox) on your server
-- color:    a name from Config.BlipColorIDs above, used on the map and in the UI
-- label:    the name players see
-- holdOnly: true = only holds zones at the start, and never fights, captures or gains influence
Config.Gangs = {
    ["police"] = {
        color = "blue",
        label = "Police",
        holdOnly = true,
    },
    ["tva"] = {
        color = "red",
        label = "TVA",
    },
    ["kva"] = {
        color = "green",
        label = "KVA",
    },
    ["tga"] = {
        color = "yellow",
        label = "TGA",
    },
    ["srra"] = {
        color = "yellow",
        label = "SRRA",
    },
}

-- ████████╗███████╗██████╗ ██████╗ ██╗████████╗ ██████╗ ██████╗ ██╗███████╗███████╗
-- ╚══██╔══╝██╔════╝██╔══██╗██╔══██╗██║╚══██╔══╝██╔═══██╗██╔══██╗██║██╔════╝██╔════╝
--    ██║   █████╗  ██████╔╝██████╔╝██║   ██║   ██║   ██║██████╔╝██║█████╗  ███████╗
--    ██║   ██╔══╝  ██╔══██╗██╔══██╗██║   ██║   ██║   ██║██╔══██╗██║██╔══╝  ╚════██║
--    ██║   ███████╗██║  ██║██║  ██║██║   ██║   ╚██████╔╝██║  ██║██║███████╗███████║
--    ╚═╝   ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝╚═╝╚══════╝╚══════╝

-- All zones
-- ["name"]:    used in commands such as /setterritory and /stopwar. Do not rename it later: the owner is saved under it.
-- label:       the name players see
-- defaultGang: the first owner, a name from Config.Gangs
-- influence:   the first influence, from 0 to 100
-- areas:       one or more shapes that make up the zone. They may overlap, and you can mix them. Sizes are in metres.
--
--   Circle:     { coords = vector3(x, y, z), radius = 170.0 }
--
--   Box:        { coords = vector3(x, y, z), size = vector3(width, length, height), rotation = 45.0 }
--               coords is the centre, rotation turns it like a heading and can be left out
--
--   Free shape: { points = { vector3(x, y, z), vector3(x, y, z), vector3(x, y, z) }, thickness = 100.0 }
--               3 or more corners, in order around the edge, all with the same z
--               thickness is the height, half above and half below that z (200 if left out)
--
-- Easy way to make a box or free shape: type /zone box or /zone poly in the game (ox_lib, admins only) and save it
-- in the "array" format. Then copy it from created_zones.lua in the ox_lib folder into areas.
--
-- defaultGang and influence only count the first time a zone is loaded. After that the database is used,
-- so change a saved zone with /setterritory.
Config.Territories = {
    ["eastv"] = {
        label = "East V",
        defaultGang = "police",
        influence = 100.0,
        areas = {
            { coords = vector3(908.8499755859376, -142.14999389648438, 76.37000274658203), radius = 170.0 }
        }
    },

    ["davis"] = {
        label = "Davis",
        defaultGang = "police",
        influence = 100.0,
        areas = {
            { coords = vector3(77.4000015258789, -1837.1700439453127, 25.52000045776367), radius = 170.0 }
        }
    },

    ["chamberlainhills"] = {
        label = "Chamberlain Hills",
        defaultGang = "police",
        influence = 100.0,
        areas = {
            { coords = vector3(-172.7100067138672, -1586.8199462890625, 34.83000183105469), radius = 170.0 }
        }
    },

    ["rancho"] = {
        label = "Rancho",
        defaultGang = "police",
        influence = 100.0,
        areas = {
            { coords = vector3(444.9200134277344, -1911.9100341796875, 24.6299991607666), radius = 170.0 }
        }
    },

    -- Turned box, lined up with the streets of the town
    ["sandyshores"] = {
        label = "Sandy Shores",
        defaultGang = "police",
        influence = 100.0,
        areas = {
            { coords = vector3(1830.0, 3750.0, 35.0), size = vector3(460.0, 320.0, 80.0), rotation = 30.0 }
        }
    },

    -- Free shape, around the lake and the houses
    ["mirrorpark"] = {
        label = "Mirror Park",
        defaultGang = "police",
        influence = 100.0,
        areas = {
            {
                points = {
                    vector3(1140.0, -290.0, 65.0),
                    vector3(1260.0, -350.0, 65.0),
                    vector3(1330.0, -480.0, 65.0),
                    vector3(1400.0, -600.0, 65.0),
                    vector3(1300.0, -740.0, 65.0),
                    vector3(1060.0, -810.0, 65.0),
                    vector3(970.0, -740.0, 65.0),
                    vector3(950.0, -560.0, 65.0),
                    vector3(1000.0, -410.0, 65.0),
                },
                thickness = 120.0
            }
        }
    },
}
