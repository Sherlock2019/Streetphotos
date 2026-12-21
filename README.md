# Streets of Life, the street photo map

Take a picture, pin it where you took it, sign it with your name. Repository: `Streetphotos` (local folder `StreetEye`, its first name). Sister project of [Saigon Photo Shoot](https://github.com/Sherlock2019/saigonphotoshoot).

## WHY

A beautiful street photo loses its place as soon as it is posted: social apps show it for a day, and the next photographer cannot find the spot. A photo website also has to store everybody's pictures, which soon fills its disk.

| Same request: "Where can I take a photo like this in Saigon?" | General AI assistant | StreetEye |
|---|---|---|
| Answer | Famous places from its training | Real pictures pinned where they were taken |
| Author | Unknown | Named, with a link to their Instagram |
| Up to date | Not guaranteed | Date shown on each picture |

The first column is what such assistants usually answer, not a measured test.

## WHAT

An installable phone app. Every photo is a **stamp** on an OpenStreetMap map.

- **Home page**: a carousel of the latest photos, a search bar (cities worldwide, photo titles, authors), country and city filters, a photo wall and the map. Anyone can look; a Log in button is always at the top.
- **Map** (`/map`): stamps close together become a pile. Tap a pile to see who took what, tap a name to see that person's stamps, tap a stamp to open the full photo with its author, Instagram, date and directions.
- **Photographers**: each one makes a public profile (picture, city, a few words, Instagram); visitors follow them on Instagram, filter the photos by photographer and period (24 hours, week, month), and see the **walking path**, a line between their photos in the order they were taken. The path is off until the photographer switches it on, it never includes "area only" photos, and the app does not follow anyone's GPS.
- **Camera button**: take or choose a picture, check the place, agree to share, done.
- **Me**: my stamps, my name and Instagram, stop sharing a photo, delete my account.
- **Organiser** (`/admin`): Google sign-in codes, reported photos, demo photos.

It is not a photo store: the full photos stay in each person's own Google Drive.

## SO WHAT

*Draft.* Photographers get found, visitors find places to shoot, the event website gains members and venues, and the running cost stays low because the photos are not stored here: about 15 KB per photo.

## HOW

- `server.mjs`: Node.js, no dependencies, SQLite in `data/`. `public/`: the app, without a build step.
- **Accounts**: email or username with a password, or Google. An email account can make a profile at once and connects Google Drive to add photos. The organiser makes a new-password link in `/admin`; no email is sent.
- **Membership**: 3 months free, then US$9 a month (`OFFER` in `server.mjs`). *Draft: the date is counted and shown, but no payment company is connected, so nothing is charged or blocked.* Terms and privacy: `/terms`, a draft for a lawyer to check.
- **Google Drive**: Google, with the narrow `drive.file` permission: the app sees only the files it creates. The long-lived key Google gives is stored encrypted.
- **A new photo**: the phone redraws it (up to 4096 pixels, hidden GPS data removed), sends it straight to the person's Drive, in a folder named StreetEye; the server checks that the file is theirs, opens it to "anyone with the link", and stores the place, the link and a 240 × 280 stamp.
- **Why Drive and not Google Photos**: since 31 March 2025 the Google Photos interface no longer lets apps share photos ([Google's notice](https://developers.google.com/photos/support/updates)).
- **Safety**: consent box, "show only the area" (the exact place is then never stored), report button, hidden after three reports, removing a photo closes its sharing.
- **Cities**: `public/places.txt`, 31,838 cities from [GeoNames](https://www.geonames.org/) (CC BY 4.0). Search and filters run on our server, so nothing a visitor types goes to another company. Streets and addresses are not searchable. A photo belongs to the biggest nearby city.
- **Tests**: `node test.mjs` runs the server against a pretend Google (`fake-google.mjs`).
- **Limits**: a real Google account has not been tried until the organiser enters the codes; showing the full photo relies on Google's public image address for shared files, which Google does not promise to keep; the map loads the latest 5,000 photos; OpenStreetMap's free tiles are for light use.
- **Demo photos**: from Wikimedia Commons, authors and licences in `public/demo/demo.json` and on each photo.
- **Scale-up plan** (*draft*): own domain, map tiles from a paid or own server, photos loaded by area, store apps.

## WHAT NOW

Requirements: Node.js 22.13 or newer.

```bash
git clone git@github.com:Sherlock2019/Streetphotos.git
cd Streetphotos
./start.sh          # http://localhost:4410
./start.sh stop
```

Then open `/admin` and follow the steps there to switch on Google sign-in.

**Online copy:** https://streetsoflife.15-237-116-247.sslip.io (the earlier addresses lead there). Update it with `./deploy-paris.sh`, go back with `./deploy-paris.sh rollback`: two copies on ports 4411 and 4412, so it never goes offline.

Investors: *amount and use of funds to be defined.*

## WHAT NEXT

- **Now**: Google codes, then first photos from real phones.
- **Next**: likes, comments, the venues of Saigon Photo Shoot on the same map.
- **Later**: walks between photo spots, store apps.

Build it with us: we need a mobile developer and photographers. *Contact link to be added.*
