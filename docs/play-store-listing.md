# Google Play: listing text and forms (FosholNexa)

App name: FosholNexa (ফসল নেক্সা) · Category: Business (or Tools) · Free · Bengali

## Short description (≤80 chars)
ডিম-মুরগির দর, খামারের হিসাব, বই ও কমিউনিটি, সব এক অ্যাপে

## Full description
ফসল নেক্সা খামারি ও পোল্ট্রি ব্যবসায়ীদের জন্য বাংলা অ্যাপ।
• প্রতিদিনের DOC (বাচ্চা) ও রেডি মুরগি-ডিমের দর, জেলা অনুযায়ী
• খামারের ব্যাচ হিসাব, খরচ-বিক্রি, বাকির খাতা, রিমাইন্ডার
• ব্যাচের অবস্থা (সবুজ/হলুদ/লাল), আজ বিক্রি করলে লাভ কত
• রোগ চেনার গাইড (ডাক্তার দেখানোর পরামর্শসহ)
• রেট চ্যাট ও কমিউনিটি: প্রশ্ন করুন, উত্তর পান
• কেনা-বেচার বিজ্ঞাপন, বই ডাউনলোড
• নতুন দরের নোটিফিকেশন (ঐচ্ছিক)
দ্রষ্টব্য: রোগ ও টিকার তথ্য সাধারণ নির্দেশনা, চিকিৎসার জন্য পশুচিকিৎসকের পরামর্শ নিন।
Website: fosholnexa.com

## Required URLs
- Privacy policy: https://fosholnexa.com/privacy.html
- Account deletion: https://fosholnexa.com/delete-account.html (also in-app)
- Contact: 01790-220686 / fosholnexa.com/contact.html

## Data safety (declare)
Collected: Name; Phone number; Approximate location (district, user typed; not GPS); Photos (community post/ads, optional); Messages (chat/community); App activity/Device ID (usage count); User-generated content. Email: not stored.
Shared: not sold; other users see posted content. Encrypted in transit: yes. Deletion: yes (in-app + web URL).
Ads: none in app. Not for children (target age 18+).

## Other declarations
- Foreground service (special use): FastService polls for chat/news notifications (opt-in).
- Permissions: notifications, internet, vibrate.
- Content rating questionnaire: user-generated content (chat/community), no violence.
- Financial features: none (accounts are bookkeeping only).

## Checklist
1. Upload AAB (versionCode 25+) signed with the existing key via Play App Signing.
2. Add Play's app-signing SHA-1 to the Android OAuth client in Google Cloud (Google sign-in).
3. Closed test: 12+ testers, opted in for 14 continuous days, then apply for production.
4. Store listing: icon 512, feature graphic 1024x500, 2+ phone screenshots.
5. Data safety, content rating, target audience, ads declaration, app access (Google login: give reviewers a test route or note).
