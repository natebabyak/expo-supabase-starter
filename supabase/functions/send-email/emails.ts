export type HookPayload = {
  user: {
    email: string;
    new_email?: string;
  };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to: string;
    email_action_type: string;
    token_new: string;
    token_hash_new: string;
  };
};

type Template = {
  subject: string;
  body: string;
  /** Label of the confirmation link. Omit for emails that have no link. */
  action?: string;
};

type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

const templates: Record<string, Template> = {
  signup: {
    subject: "Confirm your email address",
    body: "Confirm this email address to finish signing up.",
    action: "Confirm email address",
  },
  invite: {
    subject: "You've been invited",
    body: "You've been invited to create an account.",
    action: "Accept invitation",
  },
  magiclink: {
    subject: "Your sign-in link",
    body: "Use the link or code below to sign in. It expires shortly and only works once.",
    action: "Sign in",
  },
  email: {
    subject: "Your sign-in code",
    body: "Use the link or code below to sign in. It expires shortly and only works once.",
    action: "Sign in",
  },
  recovery: {
    subject: "Reset your password",
    body: "We received a request to reset your password. If this wasn't you, ignore this email.",
    action: "Reset password",
  },
  email_change: {
    subject: "Confirm your email change",
    body: "Confirm the change to your account's email address. If this wasn't you, ignore this email.",
    action: "Confirm email change",
  },
  reauthentication: {
    subject: "Your verification code",
    body: "Use the code below to verify your identity. It expires shortly.",
  },
  password_changed_notification: {
    subject: "Your password was changed",
    body: "The password for your account was changed. If this wasn't you, reset it right away.",
  },
  email_changed_notification: {
    subject: "Your email address was changed",
    body: "The email address for your account was changed. If this wasn't you, contact support.",
  },
  phone_changed_notification: {
    subject: "Your phone number was changed",
    body: "The phone number for your account was changed. If this wasn't you, contact support.",
  },
  identity_linked_notification: {
    subject: "A sign-in method was added",
    body: "A new sign-in method was linked to your account. If this wasn't you, contact support.",
  },
  identity_unlinked_notification: {
    subject: "A sign-in method was removed",
    body: "A sign-in method was removed from your account. If this wasn't you, contact support.",
  },
  mfa_factor_enrolled_notification: {
    subject: "Two-factor authentication was added",
    body: "A new authentication factor was added to your account. If this wasn't you, contact support.",
  },
  mfa_factor_unenrolled_notification: {
    subject: "Two-factor authentication was removed",
    body: "An authentication factor was removed from your account. If this wasn't you, contact support.",
  },
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Builds the emails to send for a Supabase Auth "Send Email" hook payload. */
export function buildEmails({ user, email_data }: HookPayload, supabaseUrl: string): Email[] {
  const type = email_data.email_action_type;
  const template = templates[type];
  if (!template) {
    throw new Error(`Unsupported email action type: ${type}`);
  }

  function build(to: string, token: string, tokenHash: string): Email {
    const html = [
      `<h2>${escapeHtml(template.subject)}</h2>`,
      `<p>${escapeHtml(template.body)}</p>`,
    ];
    const text = [template.body];

    if (template.action && tokenHash) {
      const params = new URLSearchParams({
        token: tokenHash,
        type,
        redirect_to: email_data.redirect_to,
      });
      const url = `${supabaseUrl}/auth/v1/verify?${params}`;
      html.push(`<p><a href="${escapeHtml(url)}">${escapeHtml(template.action)}</a></p>`);
      text.push(`${template.action}: ${url}`);
    }
    if (token) {
      html.push(`<p>Your code: <strong>${escapeHtml(token)}</strong></p>`);
      text.push(`Your code: ${token}`);
    }

    return { to, subject: template.subject, html: html.join("\n"), text: text.join("\n\n") };
  }

  if (type === "email_change" && user.new_email) {
    const { token, token_new, token_hash, token_hash_new } = email_data;

    // Supabase's field names are reversed for backward compatibility:
    // token + token_hash_new belong to the current address, and
    // token_new + token_hash belong to the new one.
    if (token_hash && token_hash_new) {
      return [
        build(user.email, token, token_hash_new),
        build(user.new_email, token_new, token_hash),
      ];
    }

    // Secure Email Change is off, so only the new address is confirmed.
    return [build(user.new_email, token_new || token, token_hash)];
  }

  return [build(user.email, email_data.token, email_data.token_hash)];
}
