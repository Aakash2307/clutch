# Email confirmation code

The confirmation screen accepts the complete code by typing, pasting or browser one-time-code autofill. The digit boxes represent one input, so users can paste the entire code at once. Supabase email codes support six to ten digits.

Organisers can confirm a new account by pasting a code into CLUTCH. After password sign-up, CLUTCH fills in the email on the confirmation page. Organisers with an existing unconfirmed account can open **Confirm your email with a code** from the login page, enter their email, and request a fresh code. Successful verification starts a session and opens the dashboard.

## Supabase setup

In the Supabase dashboard, open **Authentication → Emails → Confirm sign up** and add this line to the email body:

```html
<p>Your CLUTCH confirmation code is <strong>{{ .Token }}</strong>.</p>
```

Save the template and request a new email. Previously delivered messages will still have their original content. The template can also keep its existing confirmation link.

## Verify

1. Open `/verify-email` and request a new code using an existing unconfirmed organiser email.
2. Enter the latest code in CLUTCH and check that the dashboard opens.
3. Sign out and log in with the account's email and password.

## Implementation files

[VerifyEmailPage.jsx](../clutch/src/pages/VerifyEmailPage.jsx), [EmailCodeInput.jsx](../clutch/src/components/EmailCodeInput.jsx)
