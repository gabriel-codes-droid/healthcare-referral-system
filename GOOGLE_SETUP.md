# Google Search and Analytics setup

## Before inviting public traffic

Anyone can register as a clinic, hospital or lab, and `firestore.rules` lets every such account read all patient records. Add an approval step for new accounts, or scope patient reads to the treating organizations, before promoting the site.

## 1. Google Search Console (being found, search clicks)

1. Deploy the site.
2. Open [Search Console](https://search.google.com/search-console), choose **Add property**, then **URL prefix**, and enter `https://healthcare-referral-syst-8e790.web.app/`.
3. Choose **HTML file** verification. Put the downloaded `google....html` file in `frontend/public/`, deploy again, then press **Verify**. Keep the file there.
4. Under **Sitemaps**, submit `sitemap.xml`.
5. Under **URL inspection**, enter the home page address and press **Request indexing**.

Search terms, impressions and clicks from Google appear in the **Performance** report. Indexing can take days to weeks, and a listing or ranking is not guaranteed.

## 2. Google Analytics (visits, button clicks)

The app uses the measurement ID in `frontend/src/firebase/config.ts` (override with `VITE_FIREBASE_MEASUREMENT_ID`).

1. In the [Firebase console](https://console.firebase.google.com/), open **Project settings**, then **Integrations**, and confirm Google Analytics is linked and its web stream has the same measurement ID.
2. Deploy, open the site, press **Accept** on the cookie banner, and check **Realtime** in [Google Analytics](https://analytics.google.com/).
3. In Analytics **Admin**, under **Data streams**, open the web stream's **Enhanced measurement** settings and, under **Page views** advanced settings, turn off "Page changes based on browser history events". The app sends its own page views, so leaving it on could count them twice.
4. Under **Admin**, mark `register_submit` as a key event. Add event-scoped custom dimensions for `cta` and `placement` to see which button was clicked.
5. Under **Admin**, use **Product links** to link Search Console.

| Event | When |
|---|---|
| `page_view` | A public page is viewed |
| `cta_click` | A landing page button is pressed (`cta`, `placement`) |
| `demo_step` | The sample referral on the landing page is moved (`status`) |
| `register_submit` | The registration form is submitted, successful or not |
| `login_submit` | The sign-in form is submitted, successful or not |

## Privacy rules built into the code

- Nothing loads from Google Analytics until the visitor accepts. "Cookie settings" in the landing page footer reopens the choice.
- Only `/`, `/login` and `/register` are measured. Analytics locks as soon as someone signs in and stays off until the page is reloaded signed out. Google's [HIPAA guidance](https://support.google.com/analytics/answer/13297105) says not to use Analytics where it could collect health information.
- Never pass names, emails, organizations or form contents to `track()`.
- The site still needs a privacy policy that describes this.

## Moving to a custom domain

Change `SITE_URL` in `frontend/scripts/build.mjs`, deploy, and add the new domain as its own Search Console property.
