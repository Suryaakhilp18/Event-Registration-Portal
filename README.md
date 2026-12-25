# Event Registration Portal

[![Live portal](https://img.shields.io/badge/Open_live_portal-6528AA?style=for-the-badge&logo=vercel)](https://event-registration-portal-taupe.vercel.app/)

[Home](https://event-registration-portal-taupe.vercel.app/home.html) · [Events](https://event-registration-portal-taupe.vercel.app/events.html) · [Event details](https://event-registration-portal-taupe.vercel.app/event.html?id=103) · [Calendar](https://event-registration-portal-taupe.vercel.app/calendar.html) · [Gallery](https://event-registration-portal-taupe.vercel.app/gallery.html) · [About](https://event-registration-portal-taupe.vercel.app/about.html) · [Journal](https://event-registration-portal-taupe.vercel.app/journal.html) · [Updates](https://event-registration-portal-taupe.vercel.app/updates.html) · [Register](https://event-registration-portal-taupe.vercel.app/register.html) · [Admin](https://event-registration-portal-taupe.vercel.app/admin.html)

Browse the 2026–27 ASTEC event calendar, register for an upcoming event, and manage attendance from the organizer dashboard.

[![Deployments](https://img.shields.io/badge/Vercel-Deployments-111111?style=for-the-badge&logo=vercel)](https://github.com/Suryaakhilp18/Event-Registration-Portal/deployments) [![Navigation](https://img.shields.io/badge/Guide-Navigation-763AC6?style=for-the-badge)](#navigation) [![Stack](https://img.shields.io/badge/MERN-Tech_stack-147A64?style=for-the-badge)](#tech-stack) [![Setup](https://img.shields.io/badge/Start-Run_locally-A8145F?style=for-the-badge)](#run-locally) [![Tests](https://img.shields.io/badge/Check-Tests-354368?style=for-the-badge)](#tests)

## Deployments

| Environment | Link | Data |
| --- | --- | --- |
| Vercel | [GitHub deployment history](https://github.com/Suryaakhilp18/Event-Registration-Portal/deployments) · [Vercel workspace](https://vercel.com/suryaakhilp18/~/deployments) | [Open live portal](https://event-registration-portal-taupe.vercel.app/) · [Project dashboard](https://vercel.com/suryaakhilp18/event-registration-portal) |
| Local demo | [Windows launcher](Start-Portal.cmd) · [Open after launch](http://127.0.0.1:4313/) | SQLite |
| Local MERN | [Open after npm start](http://127.0.0.1:4310/) | MongoDB |

The opening sequence runs for 3.3 seconds, with a skip control and reduced-motion support. Each page is a separate HTML document with shared React components and CSS. Direct links bypass the intro.

The public site is a showcase. Only the event catalog comes from the server. Use fictional details in that mode. Records stay in the current browser tab, disappear when the tab closes, and never reach an organizer.

## Separate sign-ins

[Student login](https://event-registration-portal-taupe.vercel.app/student.html) uses DEMO101 or DEMO102 with password student. Select an event and sign in to continue, then open My events to see your own records. [Admin login](https://event-registration-portal-taupe.vercel.app/admin.html) uses password demo on Vercel. Switching roles replaces the active login. These are fictional profiles in the current browser tab, not production accounts. In local MERN mode, set STUDENT_ACCOUNTS to a private JSON object mapping uppercase roll numbers to passwords.

## Navigation

| Button or control | What it does |
| --- | --- |
| Event Registration Portal · Home | Open the home page |
| Menu · Close | Expand or collapse navigation on small screens |
| Events · About · Highlights · Gallery | Browse mission themes, the organizer and event imagery |
| Slide dots · Pause · Play | Choose a featured event or control autoplay |
| Calendar · View calendar · All events | Open the event schedule |
| All · Upcoming · Past · Month · Search | Combine date and status filters with event, activity or theme keywords |
| Reset filters · Show all events | Restore the full calendar |
| Export calendar (PDF) | Download the matching events in date order on A4 pages |
| Add to Google Calendar | Open the event editor with the correct IST time, date and description. Select Save to add it |
| Read more · View details · Gallery tiles | Inspect an event and return to the page |
| Register · Register now · Confirm registration | Submit name, roll number and email and receive a reference |
| Journal · Event guides | Read activity summaries |
| Updates · Subscribe | Save an email preference. Email delivery is not configured |
| Admin · Sign in · Dashboard | Access attendance records |
| Search registrations · Check in · Undo check-in | Find attendees and correct attendance |
| Delete · Sign out | Confirm removal of a record or end the session |

## Tech stack

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white) ![CSS](https://img.shields.io/badge/CSS-663399?logo=css) ![JavaScript](https://img.shields.io/badge/JavaScript-222?logo=javascript) ![React](https://img.shields.io/badge/React_18-20232A?logo=react) ![Node](https://img.shields.io/badge/Node.js_24-225534?logo=nodedotjs) ![Express](https://img.shields.io/badge/Express_5-111?logo=express) ![MongoDB](https://img.shields.io/badge/MongoDB-124634?logo=mongodb) ![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel)

- **Client** — HTML forms, responsive CSS, JavaScript events, React hooks, conditional rendering, lists and Fetch.
- **Server** — Node.js and Express for local MERN mode. Vercel runs Express in a Node function and shares the same API handler. The public API serves only the catalog. The local MERN server supports Mongoose and MongoDB.
- **Storage** — MongoDB with Mongoose in shared mode. The offline classroom demo uses Node HTTP and SQLite.
- **Exports** — Browser-generated PDF and ICS downloads, with no external export service.

## Run locally

Install Node.js 24, then run the following commands.

```sh
git clone https://github.com/Suryaakhilp18/Event-Registration-Portal.git
cd Event-Registration-Portal
npm run demo
```

Open [the local demo](http://127.0.0.1:4310/). The local SQLite password defaults to `Campus@2027`. The Windows launcher uses port 4313. Neither demo password should be used for shared deployments.

### MERN setup

Start MongoDB locally or prepare a MongoDB Atlas database. In PowerShell 7, run the following from the repository root.

```powershell
npm.cmd install
$env:MONGODB_URI = Read-Host "MongoDB connection string" -MaskInput
$env:ADMIN_PASSWORD = Read-Host "Private admin password" -MaskInput
npm.cmd start
```

### Vercel setup

Import the repository using the **Other** preset and the repository root. [vercel.json](vercel.json) serves the public directory and routes API requests to [api/portal.js](api/portal.js). The hosted API never connects to Atlas and rejects registration writes. Sign in with the prefilled demo password (demo) to manage fictional records in this tab. The separate local MERN backend remains available for coursework.

## Project design

**Project 5 · Web Application Development** — Separate sign-up forms make duplicate registrations and attendance reconciliation difficult. The portal connects each student registration to a fixed event ID. ASTEC is the organizer of the current six tentative events. [calendar.js](calendar.js) holds titles, dates, themes and activities. All times use IST and venues are pending.

The server checks event deadlines, normalizes emails and roll numbers, and enforces two unique indexes per event.

```js
schema.index({event:1,email:1},{unique:true})
schema.index({event:1,roll:1},{unique:true})
```

| Endpoint | Purpose |
| --- | --- |
| GET /api/events | Read the schedule and session state |
| POST /api/student-login | Sign in as a student |
| GET /api/mine | View the signed-in student’s records |
| POST /api/entries | Validate a registration and issue a reference |
| POST /api/subscribe | Store an update preference |
| POST /api/login or /api/logout | Start or end an organizer session |
| GET /api/entries | List registrations for the signed-in organizer |
| PATCH or DELETE /api/entries/:id | Change attendance or remove a record |

## Tests

Run `npm test` with Node.js 24. The suite checks the SQLite handler, expired events, duplicate entries, subscriptions, login, attendance, deletion, logout and PDF structure. These checks do not test a live MongoDB connection.

## Output screens

[Home](https://event-registration-portal-taupe.vercel.app/home.html) leads to the [searchable calendar](https://event-registration-portal-taupe.vercel.app/calendar.html). Registration returns a reference and the dashboard shows attendance status. [Try the registration page](https://event-registration-portal-taupe.vercel.app/register.html) and [open the dashboard](https://event-registration-portal-taupe.vercel.app/admin.html).

## Conclusion and enhancements

The project covers registration and attendance management across six scheduled events. Before collecting real student data, verify database connectivity, configure a private admin password, add login throttling, and define a retention period. Future work includes individual organizer accounts and verified email delivery.

