# Meta App Setup Guide

This is the setup you need to do **before** using the Bulk Uploader. It takes ~10 minutes.

## Step 1: Create a Meta Developer App

1. Go to [developers.facebook.com](https://developers.facebook.com)
2. Click **My Apps** → **Create App**
3. Select **Business** as the app type
4. Give it a name (e.g., "Bulk Ad Uploader")
5. Connect it to your **Business Manager** (required for ads)

## Step 2: Add the Ads Use Case

1. In your app dashboard, go to **Add Products**
2. Find **Marketing API** and click **Set Up**
3. This enables the "Create & manage ads" capability

## Step 3: Create a System User Token

This is more reliable than a personal access token.

1. Go to [Business Settings](https://business.facebook.com/settings/) → **Users** → **System Users**
2. Click **Add** → create a System User (Admin role)
3. Click **Add Assets** → assign your **Ad Account(s)** and **Page(s)**
4. Click **Generate Token**
5. Select these permissions:
   - `ads_management`
   - `ads_read`
   - `business_management`
   - `pages_show_list`
6. Copy the token — you'll paste it in the app's Settings page

## Step 4: Add a Privacy Policy URL

1. In your app settings, go to **Settings** → **Basic**
2. Add a Privacy Policy URL — a Google Doc works fine
3. Save changes

## Step 5: Publish the App (CRITICAL)

> **This is the #1 mistake people make.** Development mode will NOT work for creating ads. Your app MUST be in Live mode.

1. Go to your app's **App Review** section
2. Toggle the app to **Live**
3. You may need to complete the Business Verification if prompted

## Step 6: Paste Token in the Uploader

1. Open the Bulk Uploader app
2. Go to **Settings**
3. Paste your System User token
4. Select your Ad Account and Facebook Page
5. Save — you're ready to upload ads

## Troubleshooting

| Error | Fix |
|-------|-----|
| "Application does not have the capability to make API calls" | Your app is in Development mode. Publish it (Step 5) |
| "Invalid OAuth access token" | Token expired or was revoked. Generate a new one |
| "Ad account is not accessible" | Assign the ad account to your System User (Step 3) |
| "Page not authorized" | Assign the page to your System User (Step 3) |
| "(#2635) You are calling a deprecated version of the Ads API" | Update the API version in meta-api.ts |
