console.log('Testing Campfire API connection...');
console.log('Frontend: http://localhost:3000');
console.log('Backend: http://localhost:5002');

// Test health endpoint
fetch('http://localhost:5002/health')
  .then(response => response.json())
  .then(data => {
    console.log('✅ Server health check:', data);
    return testLogin();
  })
  .catch(error => {
    console.error('❌ Server health check failed:', error.message);
  });

async function testLogin() {
  try {
    const response = await fetch('http://localhost:5002/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'buyer@example.com',
        password: 'password123'
      })
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Login test successful');
      console.log('User:', data.user.name, '(' + data.user.userType + ')');
      console.log('Token received:', data.token.substring(0, 20) + '...');
    } else {
      const error = await response.text();
      console.error('❌ Login test failed:', response.status, error);
    }
  } catch (error) {
    console.error('❌ Login test error:', error.message);
  }
}