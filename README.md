# 🐷 Fundesign Fund

The design team's piggy bank. Live site: https://ishowkot.github.io/fundesign/

A glass piggy fills with golden liquid as the team pays in. The site only shows the fund; the money data lives in [`data.json`](data.json).

## Updating (for the person who keeps the books)

**One-time setup (Mac):**

```sh
curl -fsSL https://raw.githubusercontent.com/iShowkot/fundesign/main/install.sh | bash
```

Open a new terminal window, then:

```sh
piggy status                 # who paid, who didn't, money left
piggy paid Rafi              # Rafi paid the full amount
piggy paid Rafi 200          # Rafi paid 200
piggy add Sara               # new person
piggy spent 300 pizza        # take money out
piggy newmonth               # reset everyone to unpaid
```

Every command commits and pushes for you. The site refreshes within about a minute, and open pages update on their own.

**No terminal?** Open `data.json` on github.com, click the pencil, change the numbers, commit.

## data.json

```json
{ "currency": "৳", "due": 500, "spent": 0, "updated": "2026-12-02",
  "members": [ { "name": "Rafi", "paid": 500 } ] }
```

`due` is the amount each person should pay. Money in the piggy = everything paid − `spent`.

## Developing the site

`index.html` is built from `src/` (Three.js is bundled in, so it works offline): `npm install && npm run build`.
