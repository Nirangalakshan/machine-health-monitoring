// import { app, BrowserWindow, ipcMain } from "electron";
// import { createRequire } from "node:module";
// import { fileURLToPath } from "node:url";
// import path from "node:path";

// const __dirname = path.dirname(fileURLToPath(import.meta.url));

// // Set working directory to ensure package.json is found (commented out to avoid ASAR issues)
// // process.chdir(__dirname);

// // Use createRequire for CommonJS modules
// const require = createRequire(import.meta.url);

// const { SerialPort } = require("serialport");

// // Handle serial port listing
// ipcMain.handle("list-ports", async () => {
//   try {
//     const ports = await SerialPort.list();
//     console.log(
//       "Ports found:",
//       ports.map((port: { path: string }) => port.path)
//     );
//     return ports.map((port: { path: string }) => port.path);
//   } catch (error) {
//     console.error("Error listing ports:", error);
//     return [];
//   }
// });

// // CRC-16 calculation function
// const calculateCRC16 = (data: number[]): number => {
//   let crc = 0xffff;
//   const polynomial = 0xa001;

//   for (const byte of data) {
//     crc ^= byte;
//     for (let i = 0; i < 8; i++) {
//       const lsb = crc & 0x0001;
//       crc >>= 1;
//       if (lsb) crc ^= polynomial;
//     }
//   }
//   return crc;
// };

// // Handle opening a serial port
// let serialPort: typeof SerialPort.prototype | null = null;
// ipcMain.handle(
//   "open-port",
//   async (_event, portPath: string, baudRate: number = 9600) => {
//     return new Promise((resolve, reject) => {
//       if (serialPort && serialPort.isOpen) {
//         return resolve({
//           success: false,
//           error: "Another port is already open",
//         });
//       }

//       serialPort = new SerialPort({
//         path: portPath,
//         baudRate: baudRate,
//         autoOpen: false,
//       });

//       let byteBuffer: number[] = [];

//       serialPort.open((err: Error | null) => {
//         if (err) {
//           console.error("Error opening port:", err);
//           serialPort = null;
//           return reject({ success: false, error: err.message });
//         }

//         console.log(`Serial port ${portPath} opened at baud rate ${baudRate}`);
//         resolve({ success: true });

//         serialPort.on("data", (data: Buffer) => {
//           const bytes = Array.from(data);
//           byteBuffer = [...byteBuffer, ...bytes];

//           while (byteBuffer.length >= 8) {
//             const frame = byteBuffer.slice(0, 8);
//             byteBuffer = byteBuffer.slice(8);

//             if (frame[0] !== 0x07) {
//               console.warn("Invalid frame start:", frame);
//               if (win && !win.isDestroyed()) {
//                 win.webContents.send("serial-error", `Invalid frame start: ${frame}`);
//               }
//               continue;
//             }

//             const receivedCRC = (frame[7] << 8) | frame[6];
//             const calculatedCRC = calculateCRC16(frame.slice(0, 6));
//             if (receivedCRC !== calculatedCRC) {
//               console.warn("CRC mismatch:", frame);
//               if (win && !win.isDestroyed()) {
//                 win.webContents.send("serial-error", `CRC mismatch: ${frame}`);
//               }
//               continue;
//             }

//             const hexString = frame
//               .map((b) => b.toString(16).padStart(2, "0"))
//               .join(" ")
//               .toUpperCase();
//             const decimalString = frame
//               .map((b) => b.toString(10).padStart(3, "0"))
//               .join(" ");

//             console.log("Serial HEX data received:", hexString);
//             console.log("Serial DECIMAL data received:", decimalString);

//             let voltageVolts: string | undefined = undefined;
//             if (frame[0] === 0x07 && (frame[2] === 0xA6 || frame[2] === 0xA7)) {
//               const voltageLimit = ((frame[4] << 8) | frame[5]) / 10000;
//               voltageVolts = voltageLimit.toFixed(3);
//               console.log(`Voltage: ${voltageVolts} V`);
//             }

//             let tempCelsius: string | undefined = undefined;
//             if (frame[0] === 0x07 && frame[2] === 0xA5) {
//               const tempRaw = (frame[4] << 8) | frame[5];
//               const tempC = tempRaw / 100;
//               tempCelsius = tempC.toFixed(1);
//               console.log(`Temperature: ${tempCelsius} °C`);
//             }

//             if (win && !win.isDestroyed()) {
//               win.webContents.send("serial-data", {
//                 hex: hexString,
//                 parsed: voltageVolts,
//               });
//             }
//           }
//         });

//         serialPort.on("error", (err: Error) => {
//           console.error("Serial port error:", err);
//           if (win && !win.isDestroyed()) {
//             win.webContents.send("serial-error", err.message);
//           }
//         });

//         serialPort.on("close", () => {
//           console.log("Serial port closed");
//           serialPort = null;
//           byteBuffer = [];
//           if (win && !win.isDestroyed()) {
//             win.webContents.send("serial-closed");
//           }
//         });
//       });
//     });
//   }
// );

// // Handle writing raw bytes to the serial port
// ipcMain.handle("write-port-raw", async (_event, data: Uint8Array) => {
//   return new Promise((resolve, reject) => {
//     if (!serialPort || !serialPort.isOpen) {
//       return resolve({ success: false, error: "No port is open" });
//     }

//     const buffer = Buffer.from(data);

//     serialPort.write(buffer, (err: Error | null) => {
//       if (err) {
//         console.error("Error writing raw data to port:", err);
//         return reject({ success: false, error: err.message });
//       }

//       console.log("Raw data written to port:", buffer);
//       resolve({ success: true });
//     });
//   });
// });

// // Handle closing the serial port
// ipcMain.handle("close-port", async () => {
//   try {
//     if (serialPort && serialPort.isOpen) {
//       await serialPort.close();
//       serialPort = null;
//       console.log("Main: Port closed successfully");
//     } else {
//       console.log("Main: No open port to close");
//     }
//   } catch (error) {
//     console.error("Main: Error closing port:", error);
//     throw error;
//   }
// });

// // Vite/Electron build paths
// process.env.APP_ROOT = __dirname; // Root is the directory of main.js
// export const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
// export const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
// export const RENDERER_DIST = path.join(__dirname, "../dist"); // Simplified to relative path within app.asar
// process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
//   ? path.join(process.env.APP_ROOT, "public")
//   : RENDERER_DIST;

// let win: BrowserWindow | null;

// function createWindow() {
//   win = new BrowserWindow({
//     width: 2560,
//     height: 1440,
//     resizable: false,
//     center: true,
//     frame: false,
//     autoHideMenuBar: true,
//     icon: path.join(__dirname, "public/vega.ico"),
//     webPreferences: {
//       preload: path.join(__dirname, "preload.mjs"),
//     },
//   });
//   win.webContents.openDevTools();

//   win.webContents.on("did-finish-load", () => {
//     if (win && !win.isDestroyed()) {
//       win.webContents.send("main-process-message", new Date().toLocaleString());
//     }
//   });

//   if (VITE_DEV_SERVER_URL) {
//     win.loadURL(VITE_DEV_SERVER_URL);
//   } else {
//     const filePath = path.join(RENDERER_DIST, "index.html");
//     console.log("Loading file:", filePath); // Debug log
//     win.loadFile(filePath);
//     win.setTitle("Electron Vite App");
//   }

//   ipcMain.on("minimize-window", () => {
//     win?.minimize();
//   });

//   ipcMain.on("close-window", () => {
//     win?.close();
//   });
// }

// app.on("window-all-closed", () => {
//   if (process.platform !== "darwin") {
//     app.quit();
//     win = null;
//   }
// });

// app.on("activate", () => {
//   if (BrowserWindow.getAllWindows().length === 0) {
//     createWindow();
//   }
// });

// app.whenReady().then(async () => {
//   createWindow();
//   try {
//     const ports = await SerialPort.list();
//     console.log(
//       "Startup ports:",
//       ports.map((port: { path: string }) => port.path)
//     );
//   } catch (error) {
//     console.error("Error listing ports at startup:", error);
//   }
// });








//correct one
// import { app, BrowserWindow, ipcMain } from "electron";
// import { createRequire } from "node:module";
// import { fileURLToPath } from "node:url";
// import path from "node:path";

// const __dirname = path.dirname(fileURLToPath(import.meta.url));
// const require = createRequire(import.meta.url);
// const { SerialPort } = require("serialport");
// const { ReadlineParser } = require("@serialport/parser-readline");

// let win: BrowserWindow | null = null;
// let serialPort: typeof SerialPort.prototype | null = null;
// let parser: any = null;

// // ✅ Create the main app window
// function createWindow() {
//   win = new BrowserWindow({
//     width: 2560,
//     height: 1440,
//     resizable: false,
//     center: true,
//     frame: false,
//     autoHideMenuBar: true,
//     icon: path.join(__dirname, "public/vega.ico"),
//     webPreferences: {
//       preload: path.join(__dirname, "preload.mjs"),
//     },
//   });

//   if (process.env.VITE_DEV_SERVER_URL) {
//     win.loadURL(process.env.VITE_DEV_SERVER_URL);
//   } else {
//     win.loadFile(path.join(__dirname, "../dist/index.html"));
//   }

//   win.webContents.openDevTools();

//   ipcMain.on("minimize-window", () => win?.minimize());
//   ipcMain.on("close-window", () => win?.close());
// }

// // ✅ List all ports
// ipcMain.handle("list-ports", async () => {
//   try {
//     const ports = await SerialPort.list();
//     console.log("Available ports:", ports.map((p: { path: string }) => p.path));
//     return ports.map((p: { path: string }) => p.path);
//   } catch (err) {
//     console.error("Error listing ports:", err);
//     return [];
//   }
// });

// // ✅ Open serial port and parse CSV-style Arduino data
// ipcMain.handle("open-port", async (_event, portPath = "COM7", baudRate = 9600) => {
//   return new Promise((resolve, reject) => {
//     if (serialPort && serialPort.isOpen) {
//       return resolve({ success: false, error: "Port already open" });
//     }

//     serialPort = new SerialPort({ path: portPath, baudRate, autoOpen: false });
//     parser = serialPort.pipe(new ReadlineParser({ delimiter: "\r\n" }));

//     serialPort.open((err: Error | null) => {
//       if (err) {
//         console.error(`Error opening port ${portPath}:`, err);
//         serialPort = null;
//         parser = null;
//         return reject({ success: false, error: err.message });
//       }

//       console.log(`✅ Serial port ${portPath} opened at baud ${baudRate}`);
//       resolve({ success: true });

//       parser.on("data", (line: string) => {
//         // Example line: "11:38:59.608 -> 0,25.31,-2.96,351.55"
//         const match = line.split("->");
//         if (match.length < 2) {
//           console.warn("Invalid data format:", line);
//           return;
//         }

//         const values = match[1].trim().split(",").map((v: string) => parseFloat(v));
//         if (values.length === 4 && values.every((v: number) => !isNaN(v))) {
//           const [vibration, temperature, current, voltage] = values;
//           const data = { vibration, temperature, current, voltage };
//           console.log("📡 Parsed:", data);
//           if (win && !win.isDestroyed()) {
//             win.webContents.send("serial-data", data);
//           }
//         } else {
//           console.warn("Invalid data values:", values);
//         }
//       });

//       serialPort.on("error", (err: Error) => {
//         console.error("Serial error:", err);
//         if (win && !win.isDestroyed()) {
//           win.webContents.send("serial-error", err.message);
//         }
//       });

//       serialPort.on("close", () => {
//         console.log("🔌 Serial port closed");
//         serialPort = null;
//         parser = null;
//         if (win && !win.isDestroyed()) {
//           win.webContents.send("serial-closed");
//         }
//         // Auto-reconnect after 5 seconds
//         setTimeout(() => {
//           if (!serialPort && portPath) {
//             console.log(`Attempting to reconnect to ${portPath}...`);
//             ipcMain.emit("open-port", null, portPath, baudRate);
//           }
//         }, 5000);
//       });
//     });
//   });
// });

// // ✅ Write data (if needed)
// ipcMain.handle("write-port-raw", async (_event, data: Uint8Array) => {
//   return new Promise((resolve, reject) => {
//     if (!serialPort || !serialPort.isOpen) {
//       return resolve({ success: false, error: "No port open" });
//     }

//     const buffer = Buffer.from(data);
//     serialPort.write(buffer, (err: Error | null) => {
//       if (err) {
//         console.error("Write error:", err);
//         reject({ success: false, error: err.message });
//       } else {
//         console.log("Raw data written:", buffer);
//         resolve({ success: true });
//       }
//     });
//   });
// });

// // ✅ Close port manually
// ipcMain.handle("close-port", async () => {
//   return new Promise((resolve, reject) => {
//     if (serialPort && serialPort.isOpen) {
//       serialPort.close((err: Error | null) => {
//         if (err) {
//           console.error("Error closing port:", err);
//           reject(err);
//         } else {
//           console.log("Port closed manually");
//           serialPort = null;
//           parser = null;
//           resolve(true);
//         }
//       });
//     } else {
//       console.log("No open port to close");
//       resolve(true);
//     }
//   });
// });

// // ✅ Electron lifecycle
// app.whenReady().then(async () => {
//   createWindow();

//   try {
//     const ports = await SerialPort.list();
//     console.log("Available ports at startup:", ports.map((p: { path: string }) => p.path));

//     // Auto-connect to COM7 if available
//     const com7 = ports.find((p: { path: string }) => p.path === "COM7");
//     if (com7) {
//       console.log("Auto-connecting to COM7...");
//       ipcMain.emit("open-port", null, "COM7", 9600);
//     }
//   } catch (err) {
//     console.error("Error listing ports at startup:", err);
//   }
// });

// app.on("window-all-closed", () => {
//   if (process.platform !== "darwin") app.quit();
// });










import { app, BrowserWindow, ipcMain } from "electron";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");

let win: BrowserWindow | null = null;
let serialPort: typeof SerialPort.prototype | null = null;
let parser: any = null;

// ✅ Create the main app window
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
      preload: path.join(__dirname, "preload.mjs"),
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.webContents.openDevTools();

  ipcMain.on("minimize-window", () => win?.minimize());
  ipcMain.on("close-window", () => win?.close());
}

// ✅ List all ports
ipcMain.handle("list-ports", async () => {
  try {
    const ports = await SerialPort.list();
    console.log("Available ports:", ports.map((p: { path: string }) => p.path));
    return ports.map((p: { path: string }) => p.path);
  } catch (err) {
    console.error("Error listing ports:", err);
    return [];
  }
});

// ✅ Open serial port and parse CSV-style Arduino data
ipcMain.handle("open-port", async (_event, portPath = "COM7", baudRate = 9600) => {
  return new Promise((resolve, reject) => {
    if (serialPort && serialPort.isOpen) {
      return resolve({ success: false, error: "Port already open" });
    }

    serialPort = new SerialPort({ path: portPath, baudRate, autoOpen: false });
    parser = serialPort.pipe(new ReadlineParser({ delimiter: "\r\n" }));

    serialPort.open((err: Error | null) => {
      if (err) {
        console.error(`Error opening port ${portPath}:`, err);
        serialPort = null;
        parser = null;
        return reject({ success: false, error: err.message });
      }

      console.log(`✅ Serial port ${portPath} opened at baud ${baudRate}`);
      resolve({ success: true });

      parser.on("data", (line: string) => {
        // Skip header line
        if (line.includes("Vibration_Count")) {
          console.log("Skipping header:", line);
          return;
        }

        // Parse CSV data: vibration,temperature,current,voltage
        const values = line.trim().split(",").map((v: string) => parseFloat(v));
        if (values.length === 4 && values.every((v: number) => !isNaN(v))) {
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

      serialPort.on("error", (err: Error) => {
        console.error("Serial error:", err);
        if (win && !win.isDestroyed()) {
          win.webContents.send("serial-error", err.message);
        }
      });

      serialPort.on("close", () => {
        console.log("🔌 Serial port closed");
        serialPort = null;
        parser = null;
        if (win && !win.isDestroyed()) {
          win.webContents.send("serial-closed");
        }
        // Auto-reconnect after 5 seconds
        setTimeout(() => {
          if (!serialPort && portPath) {
            console.log(`Attempting to reconnect to ${portPath}...`);
            ipcMain.emit("open-port", null, portPath, baudRate);
          }
        }, 5000);
      });
    });
  });
});

// ✅ Write data (if needed)
ipcMain.handle("write-port-raw", async (_event, data: Uint8Array) => {
  return new Promise((resolve, reject) => {
    if (!serialPort || !serialPort.isOpen) {
      return resolve({ success: false, error: "No port open" });
    }

    const buffer = Buffer.from(data);
    serialPort.write(buffer, (err: Error | null) => {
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

// ✅ Close port manually
ipcMain.handle("close-port", async () => {
  return new Promise((resolve, reject) => {
    if (serialPort && serialPort.isOpen) {
      serialPort.close((err: Error | null) => {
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

// ✅ Electron lifecycle
app.whenReady().then(async () => {
  createWindow();

  try {
    const ports = await SerialPort.list();
    console.log("Available ports at startup:", ports.map((p: { path: string }) => p.path));

    // Auto-connect to COM7 if available
    const com7 = ports.find((p: { path: string }) => p.path === "COM7");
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