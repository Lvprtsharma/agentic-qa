// Invalid and probe inputs for the SB-3 login scenarios (doc/jira-sb-3-test-scenarios.md, Preconditions and test data).
export const LOGIN_INPUTS = {
  wrongPassword: 'wrong_pass',
  unknownUsername: 'unknown_user',
  wrongCaseUsername: 'Standard_User',
  whitespaceUsername: '   ',
  longUsername: 'a'.repeat(256),
  markupUsername: '<b>sb3</b>',
  sqlPayload: "' OR '1'='1",
} as const;
