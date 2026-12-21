# Saigon Photo Shoot, the photo-map app

Repository: `Streetphotos` (local folder `StreetEye`). This is a starter: a page and the plan. The map is not built yet. The event website is in [saigonphotoshoot](https://github.com/Sherlock2019/saigonphotoshoot).

## WHY

A beautiful street photo loses its place as soon as it is posted: social apps show it for a day, and the next photographer cannot find the spot.

| Same request: "Where can I take a photo like this in Saigon?" | General AI assistant | This app (planned) |
|---|---|---|
| Answer | Famous places from its training | Real pictures pinned where they were taken |
| Author | Unknown | Named, with a link to the profile |
| Up to date | Not guaranteed | Date shown on each picture |

The app column describes the plan, not a working feature.

## WHAT

A phone app to take or choose a picture, pin it on a map of Vietnam and credit its author. Today the repository holds a starter page, [the plan](docs/PLAN.md) and a small server.

## SO WHAT

*Draft.* Photographers get found, visitors find places to shoot, and the event website gains members and venues.

## HOW

`server.mjs` (Node.js, no dependencies) serves `public/`. The scale-up plan is in [docs/PLAN.md](docs/PLAN.md).

## WHAT NOW

Requirements: Node.js 20 or newer.

```bash
git clone git@github.com:Sherlock2019/Streetphotos.git
cd Streetphotos
./start.sh          # http://localhost:4410
./start.sh stop
```

Investors: *amount and use of funds to be defined.*

**Online copy:** https://streeteye.15-237-116-247.sslip.io (starter page). Update it with `./deploy-paris.sh`, go back with `./deploy-paris.sh rollback`: two copies on ports 4411 and 4412, so the page never goes offline.

## WHAT NEXT

- **Now**: agree on the plan.
- **Next**: take a picture, pin it, approve it, show it on the map.
- **Later**: profiles, likes, walks between photo spots.

Build it with us: we need a mobile developer and photographers. *Contact link to be added.*
