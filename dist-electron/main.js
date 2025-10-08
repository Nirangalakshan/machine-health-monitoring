import { ipcMain, app, BrowserWindow } from "electron";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require2 = createRequire(import.meta.url);
const { SerialPort } = require2("serialport");
const { ReadlineParser } = require2("@serialport/parser-readline");
let win = null;
let serialPort = null;
let parser = null;
function createWindow() {
  win = new BrowserWindow({
    width: 2560,
    height: 1440,
    resizable: false,
    center: true,
    frame: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "public/vega.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs")
    }
  });
  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }
  win.webContents.openDevTools();
  ipcMain.on("minimize-window", () => win == null ? void 0 : win.minimize());
  ipcMain.on("close-window", () => win == null ? void 0 : win.close());
}
ipcMain.handle("list-ports", async () => {
  try {
    const ports = await SerialPort.list();
    console.log("Available ports:", ports.map((p) => p.path));
    return ports.map((p) => p.path);
  } catch (err) {
    console.error("Error listing ports:", err);
    return [];
  }
});
ipcMain.handle("open-port", async (_event, portPath = "COM7", baudRate = 9600) => {
  return new Promise((resolve, reject) => {
    if (serialPort && serialPort.isOpen) {
      return resolve({ success: false, error: "Port already open" });
    }
    serialPort = new SerialPort({ path: portPath, baudRate, autoOpen: false });
    parser = serialPort.pipe(new ReadlineParser({ delimiter: "\r\n" }));
    serialPort.open((err) => {
      if (err) {
        console.error(`Error opening port ${portPath}:`, err);
        serialPort = null;
        parser = null;
        return reject({ success: false, error: err.message });
      }
      console.log(`✅ Serial port ${portPath} opened at baud ${baudRate}`);
      resolve({ success: true });
      parser.on("data", (line) => {
        if (line.includes("Vibration_Count")) {
          console.log("Skipping header:", line);
          return;
        }
        const values = line.trim().split(",").map((v) => parseFloat(v));
        if (values.length === 4 && values.every((v) => !isNaN(v))) {
          const [vibration, temperature, current, voltage] = values;
          const data = { vibration, temperature, current, voltage };
          console.log("📡 Parsed:", data);
          if (win && !win.isDestroyed()) {
            win.webContents.send("serial-data", data);
          }
        } else {
          console.warn("Invalid data values:", line);
        }
      });
      serialPort.on("error", (err2) => {
        console.error("Serial error:", err2);
        if (win && !win.isDestroyed()) {
          win.webContents.send("serial-error", err2.message);
        }
      });
      serialPort.on("close", () => {
        console.log("🔌 Serial port closed");
        serialPort = null;
        parser = null;
        if (win && !win.isDestroyed()) {
          win.webContents.send("serial-closed");
        }
        setTimeout(() => {
          if (!serialPort && portPath) {
            console.log(`Attempting to reconnect to ${portPath}...`);
            ipcMain.emit("open-port", null, portPath, baudRate);
          }
        }, 5e3);
      });
    });
  });
});
ipcMain.handle("write-port-raw", async (_event, data) => {
  return new Promise((resolve, reject) => {
    if (!serialPort || !serialPort.isOpen) {
      return resolve({ success: false, error: "No port open" });
    }
    const buffer = Buffer.from(data);
    serialPort.write(buffer, (err) => {
      if (err) {
        console.error("Write error:", err);
        reject({ success: false, error: err.message });
      } else {
        console.log("Raw data written:", buffer);
        resolve({ success: true });
      }
    });
  });
});
ipcMain.handle("close-port", async () => {
  return new Promise((resolve, reject) => {
    if (serialPort && serialPort.isOpen) {
      serialPort.close((err) => {
        if (err) {
          console.error("Error closing port:", err);
          reject(err);
        } else {
          console.log("Port closed manually");
          serialPort = null;
          parser = null;
          resolve(true);
        }
      });
    } else {
      console.log("No open port to close");
      resolve(true);
    }
  });
});
app.whenReady().then(async () => {
  createWindow();
  try {
    const ports = await SerialPort.list();
    console.log("Available ports at startup:", ports.map((p) => p.path));
    const com7 = ports.find((p) => p.path === "COM7");
    if (com7) {
      console.log("Auto-connecting to COM7...");
      ipcMain.emit("open-port", null, "COM7", 9600);
    }
  } catch (err) {
    console.error("Error listing ports at startup:", err);
  }
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
