// Questionnaire based on "Cyber Essentials: Requirements for IT Infrastructure" v3.3 (April 2026),
// published by the NCSC: https://www.ncsc.gov.uk/sites/default/files/2026-11/Cyber-Essentials-Requirements-for-IT-Infrastructure-v3-3.pdf
// Each requirement is quoted from that document. Questions are plain-English rewordings of it.

export const REQUIREMENTS_URL =
  "https://www.ncsc.gov.uk/sites/default/files/2026-11/Cyber-Essentials-Requirements-for-IT-Infrastructure-v3-3.pdf";
export const REQUIREMENTS_LABEL = "Cyber Essentials: Requirements for IT Infrastructure v3.3 (April 2026)";
export const OVERVIEW_URL = "https://www.ncsc.gov.uk/cyberessentials/overview";

export type ControlId = "firewalls" | "secure-configuration" | "update-management" | "access-control" | "malware-protection";

export interface Control {
  id: ControlId;
  number: number;
  name: string;
  aim: string;
}

export const CONTROLS: Control[] = [
  { id: "firewalls", number: 1, name: "Firewalls", aim: "To make sure that only secure and necessary network services can be accessed from the internet." },
  { id: "secure-configuration", number: 2, name: "Secure configuration", aim: "Ensure that computers and network devices are properly configured to reduce vulnerabilities and provide only the services required to fulfil their role." },
  { id: "update-management", number: 3, name: "Security update management", aim: "Ensure that devices and software are not vulnerable to known security issues for which fixes are available." },
  { id: "access-control", number: 4, name: "User access control", aim: "Ensure that user accounts are assigned to authorised individuals only and provide access to only those applications, computers and networks that the user needs to carry out their role." },
  { id: "malware-protection", number: 5, name: "Malware protection", aim: "To restrict execution of known malware and untrusted software, from causing damage or accessing data." },
];

/** must = a requirement the document says you "must" meet. recommended = one it says you "should". */
export type Level = "must" | "recommended";

export interface Question {
  id: string;
  control: ControlId;
  question: string;
  hint?: string;
  /** Quoted from the requirements document. */
  requirement: string;
  level: Level;
  /** Shown as "not applicable" option text when the requirement only applies in some cases. */
  notApplicable?: string;
  fix: string;
}

export const QUESTIONS: Question[] = [
  // 1. Firewalls
  {
    id: "fw-protected",
    control: "firewalls",
    question: "Is every device in scope protected by a correctly configured firewall, or a network device with firewall functionality?",
    hint: "In scope includes computers, laptops, servers, and devices used at home or on the move.",
    requirement: "You must protect every device in scope with a correctly configured firewall (or network device with firewall functionality).",
    level: "must",
    fix: "Turn on the firewall on every in-scope device, or make sure a boundary firewall protects the network it is on. Most desktop and laptop operating systems come with a software firewall; the NCSC advises turning that on.",
  },
  {
    id: "fw-default-password",
    control: "firewalls",
    question: "Have the default administrative passwords on all firewalls and routers been changed to a strong, unique password, or is remote administrative access disabled?",
    requirement: "change default administrative passwords to a strong and unique password (see password-based authentication) – or disable remote administrative access entirely",
    level: "must",
    fix: "Change every default admin password on firewalls and routers to a strong, unique password, or turn off remote administration.",
  },
  {
    id: "fw-admin-interface",
    control: "firewalls",
    question: "Is the firewall or router administrative interface blocked from the internet, or, where there is a documented business need, protected by MFA or an IP allow list with managed passwords?",
    requirement: "prevent access to the administrative interface (used to manage firewall configuration) from the internet, unless there is a clear and documented business need, and the interface is protected by one of the following controls: [...] multi-factor authentication (see MFA details below) [...] an IP allow list that limits access to a small range of trusted addresses combined with a properly managed password authentication approach",
    level: "must",
    fix: "Turn off internet access to the admin interface. If you really need it, write down why, and protect it with MFA or an IP allow list plus properly managed passwords.",
  },
  {
    id: "fw-block-inbound",
    control: "firewalls",
    question: "Do your firewalls block unauthenticated inbound connections by default?",
    requirement: "block unauthenticated inbound connections by default",
    level: "must",
    fix: "Set the default inbound rule to block, and allow only the inbound connections you need.",
  },
  {
    id: "fw-documented-rules",
    control: "firewalls",
    question: "Are inbound firewall rules approved and documented by an authorised person, with the business need recorded?",
    requirement: "ensure inbound firewall rules are approved and documented by an authorised person, and include the business need in the documentation",
    level: "must",
    fix: "Keep a list of inbound rules with who approved each one and why it is needed.",
  },
  {
    id: "fw-remove-rules",
    control: "firewalls",
    question: "Are unnecessary firewall rules removed or disabled when they are no longer needed?",
    requirement: "remove or disable unnecessary firewall rules, when they are no longer needed",
    level: "must",
    fix: "Review firewall rules regularly and remove or disable any that are no longer needed.",
  },
  {
    id: "fw-untrusted-networks",
    control: "firewalls",
    question: "Do devices used on untrusted networks, such as public wifi, have a software firewall turned on?",
    requirement: "Make sure you use a software firewall on devices which are used on untrusted networks, such as public wifi hotspots.",
    level: "must",
    notApplicable: "No devices are used on untrusted networks",
    fix: "Turn on the operating system's software firewall on laptops, tablets and phones that connect to public wifi or other networks you do not control.",
  },

  // 2. Secure configuration
  {
    id: "sc-accounts",
    control: "secure-configuration",
    question: "Do you regularly remove or disable unnecessary user accounts, such as guest accounts and unused administrator accounts?",
    requirement: "remove and disable unnecessary user accounts (such as guest accounts and administrative accounts that won't be used)",
    level: "must",
    fix: "Review accounts on every device and service, and remove or disable guest accounts and unused admin accounts.",
  },
  {
    id: "sc-default-passwords",
    control: "secure-configuration",
    question: "Are any default or guessable account passwords changed?",
    requirement: "change any default or guessable account passwords (see password-based authentication)",
    level: "must",
    fix: "Find accounts that still use a default or guessable password and change them to strong, unique passwords.",
  },
  {
    id: "sc-software",
    control: "secure-configuration",
    question: "Is unnecessary software, including applications, system utilities and network services, removed or disabled?",
    requirement: "remove or disable unnecessary software (including applications, system utilities and network services)",
    level: "must",
    fix: "Uninstall or disable software and services that are not needed for the device's role.",
  },
  {
    id: "sc-autorun",
    control: "secure-configuration",
    question: "Are auto-run features that execute files without the user agreeing turned off?",
    requirement: "disable any auto-run feature which allows file execution without user authorisation (such as when they are downloaded)",
    level: "must",
    fix: "Turn off auto-run and auto-play so that files cannot run without the user choosing to run them.",
  },
  {
    id: "sc-authentication",
    control: "secure-configuration",
    question: "Are users authenticated before they can access organisational data or services?",
    requirement: "ensure users are authenticated before allowing them access to organisational data or services",
    level: "must",
    fix: "Make sure every device and service asks users to sign in before showing organisational data.",
  },
  {
    id: "sc-locking",
    control: "secure-configuration",
    question: "Do devices have locking controls, such as a PIN, password or biometric, before a user who is physically present can use them?",
    requirement: "ensure appropriate device locking controls (see 'device unlocking', below) for users that are physically present",
    level: "must",
    fix: "Require a PIN, password or biometric to unlock every computer, laptop, tablet and phone.",
  },
  {
    id: "sc-brute-force",
    control: "secure-configuration",
    question: "Where it can be configured, are devices protected against guessing the unlock credential, by slowing down attempts or locking after no more than 10 unsuccessful attempts?",
    requirement: "You must protect your chosen authentication method (which can be biometric authentication, password or PIN) against brute-force attacks. When it's possible to configure, you should apply one of the following: ‘throttling’ the rate of attempts, so that the length of time the user must wait between attempts increases with each unsuccessful attempt. You should allow no more than 10 guesses in 5 minutes [...] locking devices after no more than 10 unsuccessful attempts. When the vendor doesn't allow you to configure the above, use the vendor's default setting.",
    level: "must",
    fix: "Set devices to lock or slow down after repeated failed unlock attempts, no more than 10. If the setting cannot be changed, keep the vendor default.",
  },
  {
    id: "sc-unlock-length",
    control: "secure-configuration",
    question: "Are PINs or passwords used only to unlock a device at least 6 characters long?",
    requirement: "If credentials are just to unlock a device, use a minimum password or PIN length of at least 6 characters. When the device unlocking credentials are also used for authentication, you must apply the full password requirements to the credentials described in User Access Controls.",
    level: "must",
    notApplicable: "Devices are unlocked only with biometrics",
    fix: "Set a minimum of 6 characters for unlock PINs and passwords. If the same credential also signs in to services, apply the full password rules in User access control.",
  },

  // 3. Security update management
  {
    id: "su-supported",
    control: "update-management",
    question: "Is all software on in-scope devices licensed and supported by its vendor?",
    hint: "Software includes operating systems, applications, firmware on routers and firewalls.",
    requirement: "be licensed and supported",
    level: "must",
    fix: "List the software and firmware in use and replace or upgrade anything that is unlicensed or no longer supported.",
  },
  {
    id: "su-unsupported-removed",
    control: "update-management",
    question: "Is unsupported software removed from devices, or cut off from the internet?",
    requirement: "be removed from devices when it becomes unsupported, or removed from scope by using a defined sub-set that prevents all traffic to or from the internet",
    level: "must",
    fix: "Remove unsupported software, or isolate it so it cannot send or receive any internet traffic.",
  },
  {
    id: "su-automatic",
    control: "update-management",
    question: "Are automatic updates turned on where possible?",
    requirement: "have automatic updates enabled where possible",
    level: "must",
    fix: "Turn on automatic updates for operating systems, applications and firmware wherever the option exists.",
  },
  {
    id: "su-14-days",
    control: "update-management",
    question: "Are security updates that fix critical or high-risk vulnerabilities, or vulnerabilities with a CVSS v3 score of 7 or above, or where the vendor gives no severity, installed within 14 days of release?",
    requirement: "be updated, including vulnerability fixes, within 14 days* of release, where: the update fixes vulnerabilities described by the vendor as ‘critical’ or ‘high risk’ [...] the update addresses vulnerabilities with a CVSS v3 base score of 7 or above [...] there are no details of the level of vulnerabilities that the update fixes provided by the vendor",
    level: "must",
    fix: "Check for updates at least every two weeks and install critical and high-risk fixes, and updates with no stated severity, within 14 days of release.",
  },
  {
    id: "su-all-updates",
    control: "update-management",
    question: "Are all released updates, not only critical ones, applied within 14 days of release?",
    requirement: "For optimum security we strongly recommend (but it's not mandatory) that all released updates are applied within 14 days of release.",
    level: "recommended",
    fix: "Aim to install every update within 14 days, not only the critical and high-risk ones.",
  },

  // 4. User access control
  {
    id: "ac-process",
    control: "access-control",
    question: "Is there a process to create and approve user accounts?",
    requirement: "have in place a process to create and approve user accounts",
    level: "must",
    fix: "Write down who can request and who approves new accounts, and follow it for every account, including third-party accounts.",
  },
  {
    id: "ac-unique",
    control: "access-control",
    question: "Are users authenticated with unique credentials before they are given access to applications or devices?",
    requirement: "authenticate users with unique credentials before granting access to applications or devices",
    level: "must",
    fix: "Give each person their own account and stop sharing logins.",
  },
  {
    id: "ac-leavers",
    control: "access-control",
    question: "Are user accounts removed or disabled when they are no longer needed, for example when someone leaves?",
    requirement: "remove or disable user accounts when they're no longer required (for example, when a user leaves the organisation or after a defined period of account inactivity)",
    level: "must",
    fix: "Disable accounts on the day someone leaves, and review inactive accounts regularly.",
  },
  {
    id: "ac-mfa",
    control: "access-control",
    question: "Is MFA used where it is available, and always for authentication to cloud services?",
    requirement: "implement MFA, where available – authentication to cloud services must always use MFA",
    level: "must",
    fix: "Turn on MFA for every cloud service, such as email, file storage and business apps, and wherever else it is offered.",
  },
  {
    id: "ac-admin-separate",
    control: "access-control",
    question: "Do administrators use separate accounts for administrative work only, with no email or web browsing?",
    requirement: "use separate accounts to perform administrative activities only (no emailing, web browsing or other standard user activities that may expose administrative privileges to avoidable risks)",
    level: "must",
    fix: "Give administrators a separate admin account for admin tasks, and have them do email and web browsing from a standard account.",
  },
  {
    id: "ac-privileges",
    control: "access-control",
    question: "Are special access privileges removed or disabled when no longer required, for example when someone changes role?",
    requirement: "remove or disable special access privileges when no longer required (when a member of staff changes role, for example)",
    level: "must",
    fix: "Review admin and other privileged access regularly and when roles change, and remove what is no longer needed.",
  },
  {
    id: "ac-brute-force",
    control: "access-control",
    question: "Where passwords are used, are they protected against guessing by MFA, by slowing down attempts, or by locking after no more than 10 unsuccessful attempts?",
    requirement: "Passwords are protected against brute-force password guessing by implementing at least one of: multi-factor authentication (see above) [...] ‘throttling’ the rate of attempts, so that the length of time the user must wait between attempts increases with each unsuccessful attempt. You should allow no more than 10 guesses in 5 minutes [...] locking devices after no more than 10 unsuccessful attempts",
    level: "recommended",
    fix: "Use MFA, or set accounts and devices to slow down or lock after repeated failed sign-ins.",
  },
  {
    id: "ac-password-quality",
    control: "access-control",
    question: "Where passwords are used, is password quality managed by MFA, a minimum length of 12 characters, or a minimum of 8 characters with blocking of common passwords?",
    requirement: "Use technical controls to manage the quality of passwords. This will include one of the following: Using multi-factor authentication (see above) [...] A minimum password length of at least 12 characters, with no maximum length restrictions [...] A minimum password length of at least 8 characters, with no maximum length restrictions and use automatic blocking of common passwords using a deny list",
    level: "recommended",
    fix: "Use MFA, or set a minimum password length of 12, or 8 with a deny list of common passwords. Do not set a low maximum length.",
  },
  {
    id: "ac-password-support",
    control: "access-control",
    question: "Are users supported to choose unique passwords, for example with guidance on longer passwords or a password manager, and without forced regular password changes or complexity rules?",
    requirement: "Support users to choose unique passwords for their work accounts by: educating people about avoiding common passwords, such as a pet's name, common keyboard patterns or passwords they have used elsewhere. This could include teaching people to use the password generator feature built into some password managers [...] encouraging people to choose longer passwords by promoting the use of multiple words (a minimum of three) to create a password (such as the NCSC’s guidance on using three random words) [...] providing usable secure storage for passwords (for example a password manager or secure locked cabinet) with clear information about how and when it can be used [...] not enforcing regular password expiry [...] not enforcing password complexity requirements",
    level: "recommended",
    fix: "Share guidance on avoiding common passwords and using three random words, offer a password manager, and stop forcing regular password changes and complexity rules.",
  },

  // 5. Malware protection
  {
    id: "mp-active",
    control: "malware-protection",
    question: "Is a malware protection mechanism active on every device in scope?",
    requirement: "You must make sure that a malware protection mechanism is active on all devices in scope. For each device, you must use at least one of the options listed below.",
    level: "must",
    fix: "Turn on malware protection on every device: anti-malware software on Windows and macOS, or application allow listing.",
  },
  {
    id: "mp-configured",
    control: "malware-protection",
    question: "Is the malware protection kept up to date, and configured to stop malware running, stop malicious code executing and block connections to malicious websites, or, for allow listing, to run only approved and signed applications?",
    requirement: "In all cases the software must be active, kept up to date in accordance with the vendor's instructions, and configured to work as detailed below",
    level: "must",
    fix: "Check the protection is up to date and its real-time, malicious-code and web protection are on. For allow listing, keep the approved list current and block unsigned apps.",
  },
  {
    id: "mp-allow-list",
    control: "malware-protection",
    question: "If you use application allow listing, are applications actively approved before they are deployed, and are users prevented from installing unsigned applications?",
    requirement: "Only approved applications, restricted by code signing, are allowed to execute on devices. You must: actively approve such applications before deploying them to devices [...] maintain a current list of approved applications, users must not be able to install any application that is unsigned or has an invalid signature",
    level: "must",
    notApplicable: "We do not use application allow listing",
    fix: "Approve apps before deployment, keep the approved list up to date, and stop users installing unsigned apps or apps with an invalid signature.",
  },
];
