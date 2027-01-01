# SY_Territories

[![A war about to start in East V](https://sy-docs.vercel.app/previews/territories/territories.webp)](https://sy-docs.vercel.app/docs/territories/)

**[Documentation](https://sy-docs.vercel.app/docs/territories/)** | **[Installation](https://sy-docs.vercel.app/docs/territories/installation/)** | **[Configuration](https://sy-docs.vercel.app/docs/territories/configuration/)** | **[Commands](https://sy-docs.vercel.app/docs/territories/commands/)** | **[Exports](https://sy-docs.vercel.app/docs/territories/integrations/)**

Gang zones, influence and wars for ESX, QBCore, Qbox and standalone servers. Needs `ox_lib` and `oxmysql`.

## How it works

- Every zone has an owner and an influence from 0% to 100%.
- While the owner has the most players in the zone, influence goes up. While another gang has the most, it goes down, and at 0% that gang takes the zone.
- Police can hold zones at the start, but they never fight for them.
- Admins start wars with `/createwar`. After a countdown, the war box shows the time left and the fighters on each side.
- Zones can be circles, turned boxes or free shapes.
- Players can move and resize their own boxes with `/setinfuipos` and `/setwaruipos`.

## Previews

| A gang holds the zone | Police hold it: free to take |
|:---:|:---:|
| <img src="https://sy-docs.vercel.app/previews/territories/influence.webp" alt="Influence box of a zone held by a gang" width="400"> | <img src="https://sy-docs.vercel.app/previews/territories/police.webp" alt="Influence box of a zone held by the police" width="400"> |
| **During a war** | **The last 3 minutes** |
| <img src="https://sy-docs.vercel.app/previews/territories/war.webp" alt="War box with a blue timer" width="400"> | <img src="https://sy-docs.vercel.app/previews/territories/war-ending.webp" alt="War box with a red timer" width="400"> |
| **Countdown** | **Create war** |
| <img src="https://sy-docs.vercel.app/previews/territories/countdown.webp" alt="Countdown before a war" width="400"> | <img src="https://sy-docs.vercel.app/previews/territories/create-war.webp" alt="Form to start a war" width="400"> |

Video of an older version:

[![SY_Territories on YouTube](https://img.youtube.com/vi/TnzAuyMVpg8/0.jpg)](https://youtu.be/TnzAuyMVpg8)

## Install

1. Download [SY_Territories.zip](https://github.com/syno-sy/SY_Territories/releases/latest/download/SY_Territories.zip). If you use the source instead, build the page first: `pnpm install`, then `pnpm build`, both in `web/`.
2. Put the `SY_Territories` folder into `resources/` and keep its name.
3. Run `sql.sql` on your database. The `INSERT` lines are only for ESX.
4. Set your framework, gangs and zones in `shared/config.lua`.
5. In `server.cfg`, add `ensure SY_Territories` after `oxmysql`, `ox_lib` and your framework.

The [installation guide](https://sy-docs.vercel.app/docs/territories/installation/) has the steps for each framework.

## Exports

Let only the gang that owns a zone use something there:

```lua
-- server
local gang = ESX.GetPlayerFromId(source).job.name -- QBCore and Qbox: Player.PlayerData.gang.name

if exports.SY_Territories:IsGangZoneOwner('eastv', gang) then
    -- the player's gang owns East V
end
```

Other scripts can also change influence and start or stop wars, see [all exports](https://sy-docs.vercel.app/docs/territories/integrations/).

## Make a release

Raise `version` in `fxmanifest.lua` and push to `main`. GitHub builds the page and publishes the release with `SY_Territories.zip`.
