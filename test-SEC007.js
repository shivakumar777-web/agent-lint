// Test file for SEC007: Hardcoded Webhook URLs Detection

import SEC007 from './src/rules/security/SEC007-hardcoded-webhook-urls.mjs';

// Test cases for hardcoded localhost URLs
const testCases = [
  {
    name: "Hardcoded localhost in webhook_url",
    code: `const config = {
  webhook_url: "http://localhost:8080/webhook",
  api_key: "12345"
};`,
    expectedIssues: 1
  },
  {
    name: "Hardcoded localhost in callback_url",
    code: `const webhookConfig = {
  callback_url: "https://localhost:3000/notify",
  secret: "abc123"
};`,
    expectedIssues: 1
  },
  {
    name: "Hardcoded 127.0.0.1 in endpoint",
    code: `const config = {
  endpoint: "http://127.0.0.1:5000/api/webhook",
  token: "xyz789"
};`,
    expectedIssues: 1
  },
  {
    name: "Multiple hardcoded localhost URLs",
    code: `const configs = [
  { webhook_url: "http://localhost:8080/webhook" },
  { callback_url: "https://localhost:3000/notify" },
  { endpoint: "http://127.0.0.1:5000/api/webhook" }
];`,
    expectedIssues: 3
  },
  {
    name: "No hardcoded URLs",
    code: `const config = {
  webhook_url: process.env.WEBHOOK_URL,
  api_key: "12345"
};`,
    expectedIssues: 0
  },
  {
    name: "Hardcoded localhost in notification_url",
    code: `const settings = {
  notification_url: "http://localhost:9090/notify",
  timeout: 5000
};`,
    expectedIssues: 1
  },
  {
    name: "Hardcoded localhost in hook_url",
    code: `const hookConfig = {
  hook_url: "https://localhost:443/webhook",
  retries: 3
};`,
    expectedIssues: 1
  },
  {
    name: "Hardcoded localhost in url",
    code: `const config = {
  url: "http://localhost:8080/api/webhook",
  method: "POST"
};`,
    expectedIssues: 1
  },
  {
    name: "Hardcoded localhost in target_url",
    code: `const webhook = {
  target_url: "http://127.0.0.1:8080/endpoint",
  headers: {"Authorization": "Bearer token"}
};`,
    expectedIssues: 1
  },
  {
    name: "Mixed valid and hardcoded URLs",
    code: `const configs = [
  { webhook_url: "https://api.example.com/webhook" },  // Valid
  { callback_url: "http://localhost:3000/notify" },   // Invalid
  { endpoint: "https://service.example.com/api" }      // Valid
];`,
    expectedIssues: 1
  }
];

// Run tests
console.log("Running SEC007 Hardcoded Webhook URLs Detection Tests...\n");

let passedTests = 0;
let totalTests = testCases.length;

for (const testCase of testCases) {
  try {
    const issues = SEC007.detect(testCase.code);
    const actualIssues = issues.length;
    
    if (actualIssues === testCase.expectedIssues) {
      console.log(`✅ PASS: ${testCase.name}`);
      console.log(`   Expected: ${testCase.expectedIssues} issues, Found: ${actualIssues} issues`);
      passedTests++;
    } else {
      console.log(`❌ FAIL: ${testCase.name}`);
      console.log(`   Expected: ${testCase.expectedIssues} issues, Found: ${actualIssues} issues`);
      if (issues.length > 0) {
        console.log("   Issues found:");
        issues.forEach(issue => {
          console.log(`     - Line ${issue.line}: ${issue.message}`);
          console.log(`       Match: "${issue.match}"`);
        });
      }
    }
    console.log("");
  } catch (error) {
    console.log(`❌ ERROR: ${testCase.name}`);
    console.log(`   Error: ${error.message}\n`);
  }
}

console.log(`Test Results: ${passedTests}/${totalTests} tests passed`);

if (passedTests === totalTests) {
  console.log("🎉 All tests passed!");
  process.exit(0);
} else {
  console.log("❌ Some tests failed!");
  process.exit(1);
}