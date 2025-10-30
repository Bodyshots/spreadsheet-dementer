// Function to remove any cached token
async function removeCachedToken() {
  try {
    const token = await chrome.identity.getAuthToken({ interactive: false });
    if (token) {
      await chrome.identity.removeCachedAuthToken({ token });
    }
  } catch (e) {
    console.log('No cached token found');
  }
}

// Function to get OAuth token - always interactive
async function getAuthToken() {
  try {
    // First remove any cached token
    await removeCachedToken();

    // Now request a new token interactively
    const token = await chrome.identity.getAuthToken({ interactive: true });
    console.log('Got new token:', token ? token.token.substring(0, 5) + '...' : 'null');
    return token;
  } catch (error) {
    console.error('Error getting auth token:', error);
    throw error;
  }
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'GET_AUTH_TOKEN') {
    getAuthToken()  // Always interactive, always removes cached token first
      .then(token => {
        console.log('Sending token to popup:', token ? token.token.substring(0, 5) + '...' : 'null');
        sendResponse({ token });
      })
      .catch(error => {
        console.error('Auth error:', error);
        sendResponse({ error: (error && error.message) || String(error) });
      });
    return true; // Will respond asynchronously
  }
});

chrome.action.onClicked.addListener(function () {
  chrome.tabs.create({ url: 'index.html' });
});

// Test function - run this from the service worker console
async function testAuth() {
  try {
    console.log('Testing authentication...');
    const token = await getAuthToken();
    console.log(token);
    console.log('Got token:', token ? token.token.substring(0, 5) + '...' : 'null');

    if (!token) {
      console.error('No token received');
      return;
    }

    console.log('Testing Sheets API access...');
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/1n9XclKCgZrLxn3p1nkUagzUMDpgpz3sjOAQ-0eoo7Ew/values/D51`,
      {
        headers: {
          'Authorization': `Bearer ${token.token}`,
          'Content-Type': 'application/json',
        }
      }
    );

    if (!res.ok) {
      const error = await res.json();
      console.error('API Error:', error);
      return;
    }

    const json = await res.json();
    console.log('API Response:', json);
    const currentValue = parseInt(json?.values?.[0]?.[0] || '0', 10);
    console.log('Current cell value:', currentValue);

    const newValue = currentValue + 1
    const res2 = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/1n9XclKCgZrLxn3p1nkUagzUMDpgpz3sjOAQ-0eoo7Ew/values/B1?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          range: 'B1',
          values: [[`=SUM(C51, D51, H51, I51) + ${newValue}`]]
        }),
      }
    )

    if (!res2.ok) {
      const error = await res2.json();
      console.error('API Error:', error);
      return;
    }
  } catch (error) {
    console.error('Test failed:', error);
  }
}