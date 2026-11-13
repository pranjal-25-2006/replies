# Sell This Automation, EP 01: the Google Review Robot

You get: a ready Apps Script (`review_requester.gs`), a 10-minute setup guide, a Claude prompt to customise it, message templates, and a pricing sheet for selling it.
Free to run. Made by @aipranjal.

## What it does
1. You (or the shop) mark a customer **Paid** in a Google Sheet.
2. **2 hours later** they get a short thank-you email with the shop's Google review link.
3. If they have not reviewed after **3 days**, they get **one** polite reminder. Then it stops.
4. Every row also gets a **WhatsApp click-to-chat link** with the same message, so the shop can send it by hand (free, no WhatsApp API needed).

## Google's rules (read this before selling it)
- Ask **every** customer, not only the happy ones. Google's policy bans "selectively soliciting positive reviews".
- **Never** offer a discount, gift or anything else for a review. Google treats that as fake engagement.
- Source: https://support.google.com/contributionpolicy/answer/7400114 and https://support.google.com/business/answer/3474122

## Setup (about 10 minutes)
1. **Get the review link.** In the Google Business Profile: Read reviews > Get more reviews, then copy the share link. (Google's help: https://support.google.com/business/answer/16816815)
2. **Create a Google Sheet** (sheets.new), name it "Review Robot".
3. **Extensions > Apps Script.** Delete the sample code, paste all of `review_requester.gs`, save.
4. **Edit CONFIG** at the top: business name, review link, sender name. Keep WAIT_HOURS = 2 and REMINDER_DAYS = 3 or change them.
5. In the toolbar choose the **setup** function and press **Run**. Google asks for permission:
   - Choose your account. You will see "Google hasn't verified this app" because it is your own script: click **Advanced > Go to (project name)** and **Allow**.
6. Back in the sheet you now have the **Customers** tab with headers, a Status dropdown and checkboxes.
7. **Test with yourself:** add your own name and email, set Status to **Paid**, then in Apps Script set WAIT_HOURS to 0 and run **runRequests**. Check your inbox. Set WAIT_HOURS back to 2.
8. Done. It now checks every hour by itself.

### Daily use
- New customer: add a row, set **Paid**. That's it.
- Customer left a review: tick **Reviewed?** (no reminder will go).
- Customer asked to stop: tick **Opted out?**.
- WhatsApp instead of email: open the **WhatsApp link** in the row and press send.

### Limits (be honest with clients)
- A free Gmail account can send emails to up to **100 recipients a day**; Google Workspace accounts up to 1,500 (https://developers.google.com/apps-script/guides/services/quotas). The script checks the remaining quota and waits for the next day.
- It sends requests. It cannot guarantee how many people will leave a review.

## The Claude prompt (to customise it for any business)
Paste this into Claude together with `review_requester.gs`:

```
You are helping me set up a Google review request automation for a small business.
Here is my Apps Script (attached / pasted below). Business details:
- Business name: [ ]
- Type of business and tone (friendly / formal): [ ]
- Google review link: [ ]
- Language(s) for the messages: [ ]
- When to send the first message after payment (hours): [ ]
- Days before the single reminder: [ ]

Please:
1. Update CONFIG with these details.
2. Rewrite MESSAGE and REMINDER in my tone, short, no pressure, asking for an honest review.
   Do NOT offer any discount, gift or reward, and do not ask only happy customers (Google's rules).
3. Keep all the logic the same unless I ask. Explain any change you make.
4. Give me the final full script, then a 5-step checklist to test it with my own email first.
```

Want to build it from scratch with Claude instead? Use this:
```
Write a Google Apps Script bound to a Google Sheet that sends a Google review request email
[2] hours after a customer's Status is set to "Paid", and one reminder [3] days later unless a
"Reviewed?" checkbox is ticked or an "Opted out?" checkbox is ticked. Use MailApp, an hourly
time-driven trigger, LockService, and check MailApp.getRemainingDailyQuota() before sending.
Also write a WhatsApp click-to-chat link (https://wa.me/<number>?text=<message>) into each row.
Never send twice. Include a setup() function that creates headers, a Status dropdown, checkboxes
and the trigger. Then give me step-by-step setup and test instructions.
```

## Message templates
- **Friendly:** "Hi {name}, thank you for choosing {business}! If you have a minute, we'd love to hear how it went. Your honest review helps other people find us: {link}"
- **Clinic / formal:** "Dear {name}, thank you for visiting {business}. If you are happy to share your experience, your honest review helps other patients: {link}"
- **Restaurant:** "Hi {name}, thanks for eating with us at {business}! Tell us how it was in an honest review: {link}"

## Pricing sheet (suggestions, not promises)
| Market | Setup | Monthly care | Why it is fair |
|---|---|---|---|
| India | Rs 2,999 one-time | Rs 499 / month (optional) | Indian review tools list Rs 899 to Rs 6,999 a month per location (e.g. Repuva on Capterra India) |
| Foreign (US/UK/AU) | $150 one-time | $29 / month (optional) | NiceJob lists $95 / month for automated review requests (get.nicejob.com/pricing, checked 13 Nov 2026); USD review tools list from about $29 / month |

Example math (not a guarantee): 10 shops on Rs 499/month = Rs 4,990 a month, plus their setup fees. 10 foreign clients on $29/month = $290 a month.

What "monthly care" includes: checking it runs, fixing problems, updating messages, a monthly count of requests sent.
If you have no client reviews yet, consider a lower intro price for your first 3 to 5 clients to earn testimonials.

## How to sell it (short)
1. Find 20 local businesses with few Google reviews (Google Maps).
2. Show them this running in a demo sheet.
3. Offer the setup, install it on **their** Google account (they own the data), and train them in 15 minutes.
