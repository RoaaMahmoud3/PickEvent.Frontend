# PickEvent · Frontend

PickEvent helps people find events, plan a day out and book tickets in English or Arabic. This repository contains the Angular client for visitors with an account and for administrators. The [PickEvent API](https://github.com/RoaaMahmoud3/PickEvent.API/tree/master) handles identity, recommendations, travel checks, availability, prices and payments.

[Run locally](#run-locally) · [Find a feature](#find-a-feature) · [Trace a request](#trace-a-request) · [Troubleshooting](#troubleshooting) · [Build and deploy](#build-and-deploy)

## Run locally

Use **Node.js 24.15 or later in the 24.x line** and **npm 11.19.0** to match the project tooling. The locked Angular CLI also accepts Node `^22.22.3` or `>=26.0.0`. The project uses the local CLI.

1. Start the [backend on master](https://github.com/RoaaMahmoud3/PickEvent.API/tree/master#run-locally) with its HTTPS profile. Confirm the development certificate is trusted on this machine.
2. In a separate terminal, run the following commands. If you already have a checkout, start in its root and skip the first two lines.

```sh
git clone --branch main https://github.com/RoaaMahmoud3/PickEvent.Frontend.git
cd PickEvent.Frontend
node --version
npm --version
npm ci
npm start
```

3. Open [http://localhost:4200/login](http://localhost:4200/login). Register a test account or sign in with an existing one. A new user needs to select at least three interests before entering the main experience.

Seeing the login page verifies that Angular loaded. A successful login followed by an authenticated event request verifies the connection to the API.

### Where the browser sends requests

Both URLs are set in [environment.ts](src/environments/environment.ts).

| Setting | Local value | Purpose |
| --- | --- | --- |
| `apiBaseUrl` | `https://localhost:7166/api` | HTTP requests to API controllers |
| `serverBaseUrl` | `https://localhost:7166` | Server-hosted resources, including image paths |

Keep the `/api` suffix on the first URL only. If you change the API host, update both values and restart the dev server. The API allows the exact origin `http://localhost:4200`. A different scheme, host or port needs a corresponding CORS change on the server.

All Angular configuration is visible to the browser. Keep signing keys, database connections and provider credentials on the server.

## Find a feature

Start with [app.routes.ts](src/app/app.routes.ts). It loads three route groups on demand. Route guards check the session, account type and interest setup. The API independently enforces permissions.

| Area | Browser routes | Where to look |
| --- | --- | --- |
| Account access | `/login`, `/register`, `/forgot-password` | [Auth routes](src/app/features/auth/auth.routes.ts) and [guards](src/app/core/guards) |
| Discovery | `/interests`, `/explore`, `/for-you`, `/categories`, `/events`, `/favorites` | [User routes](src/app/features/user/user.routes.ts) and [feature folders](src/app/features/user) |
| Planning and assistance | `/plan-your-day`, `/chatbot` | [User features](src/app/features/user) |
| Purchase and follow-up | `/basket`, `/payment-return`, `/bookings`, `/my-calendar`, `/notifications` | [User routes](src/app/features/user/user.routes.ts) |
| Administration | `/admin/events`, `/admin/planner-locations`, `/admin/bookings`, `/admin/categories`, `/admin/users` | [Admin routes](src/app/features/admin/admin.routes.ts) |

The client uses Angular 22 with Signals for reactive UI state, RxJS for asynchronous work and Angular Router for navigation. Tailwind CSS, Lucide icons and [global styles](src/styles.css) define the visual presentation. [app.config.ts](src/app/app.config.ts) connects HTTP interceptors, localised titles, scrolling, the loading indicator and toast messages.

### Behaviour worth knowing before debugging

- **For You** combines selected interests with activity. Repeat views within the 15-minute suppression window do not keep increasing the view signal. Refreshing one event repeatedly is a poor ranking test.
- **Plan Your Day** supports smart generation and manual choices. A draft can include estimated visit lengths and items needing confirmation. Check the selected activities again before adding them to the basket. An estimate for an open visit does not establish official opening hours or a fixed session duration.
- **Checkout** uses the API's latest price, package rules and capacity. Free bookings can confirm immediately. Paid bookings have a ten-minute reservation window. After the payment redirect, read the payment and booking status before showing success or attempting another checkout.
- **Reviews** require a confirmed booking. Each user can review an event once.
- **Arabic** changes the layout direction, UI strings and requested API language. A translated button and an English event description can come from different sources.

## Trace a request

Open the website, then **DevTools → Network → Fetch/XHR**. Enable **Preserve log** before navigation or checkout. Clear the list and reproduce one action. Inspect the first failing request, its initiator, method, URL, status, response and timing. On API errors, look for `title`, `detail` and `errors` when present.

| Action | Look for under `/api` | What to check |
| --- | --- | --- |
| Sign in and open Events | `POST /auth/login` then `GET /events` | Subsequent protected requests carry the active session. Never copy the token into a report. |
| Change language and request new data | A fresh catalogue request | Check `Accept-Language` and compare one returned field with the rendered text. A cached result may produce no request. |
| Generate or edit a day | `POST /day-planner/generate`, `/options` or `/validate` under the same prefix | Compare dates, group size, selected activities, warnings and travel evidence against the current draft. |
| Add a ticket | `POST /basket/items` then inspect the basket state | Check the chosen session or date, package, quantity and totals. Confirm persistence by reopening the basket. |
| Return from sandbox checkout | `GET /payments/{bookingId}` and booking details at `GET /bookings/{bookingId}` | Compare the same booking ID on both responses. A browser redirect alone cannot confirm a payment. |

**Example — a user lands back on the login page.** Start with the first protected request that returned `401`. The [auth interceptor](src/app/core/interceptors/auth-interceptor.ts) can reuse a newer token or share one refresh across concurrent requests. Check `POST /auth/refresh` and the retried request. If refresh succeeded but the retry failed, check which session was active when the original request began. Signing out during a request can cancel it intentionally.

## Troubleshooting

| Symptom | First checks and next action |
| --- | --- |
| `npm ci` fails with `ERESOLVE` or an engine warning | Compare Node and npm versions above. Check that `package.json` and `package-lock.json` come from the same revision. Inspect local changes before restoring either file. Avoid forcing an incompatible dependency tree. |
| Login shows a network error or status `0` | Check the API terminal for the HTTPS listener. Open `https://localhost:7166/swagger` in Development to check certificate trust. Then retry login on the website and inspect the browser console for CORS errors. |
| Browser blocks `OPTIONS` | Compare the request's `Origin` with the API policy. If Angular offered port 4201, free port 4200 or explicitly configure the intended origin. |
| Login succeeds but navigation redirects | Check the account role and saved interests. Inspect the guard for the destination before changing any routing rules. |
| Images fail while events load | Inspect the failed image URL in **Network → Img**. Check `serverBaseUrl`, the returned path and whether the file exists on the API host. |
| Arabic layout works but content is wrong | Inspect the [language interceptor](src/app/core/interceptors/language-interceptor.ts), API response and [translation keys](src/app/core/localization). If only the tab title is wrong, check the route's `titleKey`. |
| Planner returns fewer stops than requested | Check time windows, break length, group eligibility, budget, locks and travel. Try one area and fewer activities. Preserve unknown travel as unknown. |
| Basket or checkout returns `409` | Reload the basket and booking state. Check availability and expiry before retrying. Avoid submitting the same purchase twice. |
| `429` or planner `503` | Respect `Retry-After` when present. For a planner timeout, reduce the search scope before retrying. |
| A pasted URL returns a host 404 | Configure the host to serve `index.html` for Angular routes. Keep API and asset requests outside that fallback. |

## Build and deploy

```sh
npm run build
```

The default build uses the production configuration in [angular.json](angular.json). Use `npm run watch` for a continuous development build. The application is client-rendered. The current build configuration has no automatic production environment replacement, so check both server URLs **before** building. Deploy the generated browser files from the output directory reported by the CLI.

If a production build exceeds a budget, read the named bundle or stylesheet in the output. The initial bundle warns at 800 kB and errors at 1 MB. Individual component styles warn at 10 kB and error at 12 kB.

### Before reporting a regression

- Reproduce the issue on the real website with a test account. Check English and Arabic, narrow and desktop layouts, and both themes for UI changes.
- For session changes, sign out with a request in flight and sign in as a different test user. Previous data must not reappear.
- For purchase changes, inspect basket and booking state. Use sandbox payments only.
- Include the commit, browser, route, language, account role, steps, expected result and first failing response. Redact personal data, cookies, tokens, QR codes and payment links. Avoid sharing an unfiltered network export.
