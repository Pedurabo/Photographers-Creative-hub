const fs = require('fs');
const path = require('path');

// Function to copy server port to client directory
function copyServerPort() {
  const serverPortFile = path.join(__dirname, 'server-port.txt');
  const clientPortFile = path.join(__dirname, '..', 'client', 'public', 'server-port.txt');
  
  if (fs.existsSync(serverPortFile)) {
    const port = fs.readFileSync(serverPortFile, 'utf8').trim();
    fs.writeFileSync(clientPortFile, port);
    console.log(`Server port ${port} copied to client directory`);
  }
}

// Watch for changes to server-port.txt
fs.watch(path.join(__dirname, 'server-port.txt'), (eventType, filename) => {
  if (eventType === 'change' || eventType === 'rename') {
    setTimeout(copyServerPort, 100); // Small delay to ensure file is written
  }
});

// Initial copy
copyServerPort();
