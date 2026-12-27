# MeatMeets Admin

The staff app: orders, stock and prices, and shop settings. It uses the same backend as the customer app.

```bash
npm install
npx expo start --go
```

It uses the live server. To use a backend on your computer, put this in `.env.local`:

```
EXPO_PUBLIC_API_URL=http://<your computer's Wi-Fi address>:3000/api
```

To create a login, run `npm run admin -- <email>` in the backend folder.
