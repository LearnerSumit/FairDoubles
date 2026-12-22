# FairDoubles

Doubles groups ke liye free website: barabar matches, live link aur sahi bill split.

## Apne computer par chalana

```bash
npm install
npm run dev
```

Phir http://localhost:5178 kholein. Band karne ke liye Ctrl+C. (`npm run build` ya `npm run deploy` se pehle ise band karein, dono saath nahi chalte.)

**Apne phone par dekhna:** `npm run phone` chalayein. Phone usi Wi-Fi par ho, aur phone mein `http://<computer ka IP>:5178` kholein. ("Copy link" button phone par sirf https par chalta hai, yahan link khud select karna padega.)

## Internet par daalna (free)

1. https://dash.cloudflare.com/sign-up par free account banayein.
2. `npx wrangler login` chalayein aur browser mein allow karein.
3. `npm run deploy` chalayein. Ant mein `https://fairdoubles.<aapka-naam>.workers.dev` jaisa link milega.

Domain baad mein Cloudflare dashboard se joda ja sakta hai.

## Naam badalna

`src/config.ts` mein `SITE_NAME`, `index.html` mein `<title>` aur `og:` lines, aur `wrangler.jsonc` mein `name`.

## Kaun si file kya karti hai

| Jagah | Kaam |
|---|---|
| `shared/engine.ts` | Kaun khelega, kaun aaram karega, time ka plan, bill |
| `shared/names.ts` | WhatsApp list se naam nikalna |
| `src/screens/` | Har screen |
| `src/store.ts` | Organiser ke phone mein save karna aur server ko bhejna |
| `worker/index.ts` | Shared link aur live update |

## Check karna

```bash
npm test                 # match aur bill ke rules
npm run build            # code sahi hai ya nahi
node test/api.mjs        # live link (pehle npm run dev chalayein)
```

## Yaad rakhne wali baatein

- Organiser ka phone asli copy rakhta hai. Internet jaye to khel chalta rehta hai, aur wapas aane par players ke phone update hote hain.
- Session last change ke 30 din baad server se delete ho jata hai (`shared/api.ts` mein `KEEP_DAYS`).
- Har group ka ek hi link rehta hai. Naya session shuru hone par purane session ki jagah wahi link naya khel dikhata hai.
- Private link (`#k=` wala) jiske paas hai, woh session badal sakta hai. Phone ka data mit jaye to isi link se group wapas aata hai.
- Ads, account aur payment abhi jaan-boojh kar nahi hain. Pehle 10 asli groups ke saath test.
