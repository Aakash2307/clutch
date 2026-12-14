# Password recovery

Organisers and captains can select **Forgot password?** on the login screen. CLUTCH asks Supabase to email a recovery code, verifies the code, and lets the user set a new password. A captain who started from an invitation can return to that invitation after saving.

## Supabase setup

Open **Authentication → Emails → Reset password** and save an email body containing the recovery code:

```html
<h2>Reset your CLUTCH password</h2>
<p>Your password reset code is <strong>{{ .Token }}</strong>.</p>
<p>Enter this code on the CLUTCH password reset page.</p>
```

The recovery email uses the project's existing SMTP settings. This code-based flow uses the recovery email template and requires no redirect entry or database migration.

## Implementation files

[ResetPasswordPage.jsx](../clutch/src/pages/ResetPasswordPage.jsx), [EmailCodeInput.jsx](../clutch/src/components/EmailCodeInput.jsx)
