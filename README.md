# m-comapp

A cross-platform M-Commerce (mobile shopping) app built with React Native, for the HHDP I (React Native) assessment.

## Tech stack

| Part | Technology |
|---|---|
| Frontend (`FE/`) | React Native, Expo, TypeScript |
| Backend (`BE/`) | Node.js, Express 5, TypeScript |

## Project structure

```
BE/   REST API (feature modules: auth, user, category, product, cart, order, payment)
FE/   Expo React Native app (feature folders, shared components, theme, API client)
```

## Getting started

### Backend
```bash
cd BE
npm install
cp .env.example .env
npm run dev          # http://localhost:3000/api/v1/health
```

### Frontend
```bash
cd FE
npm install
cp .env.example .env # set EXPO_PUBLIC_API_URL to your PC's IP
npm start
```
