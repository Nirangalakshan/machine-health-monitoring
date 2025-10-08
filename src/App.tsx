// /* eslint-disable */
// /* @ts-nocheck */

// import React, { useState, useEffect, useRef } from "react";
// import {
//   Chart,
//   LineController,
//   LineElement,
//   PointElement,
//   LinearScale,
//   CategoryScale,
//   Title,
//   Tooltip,
//   Legend,
//   Filler,
// } from "chart.js";
// import { Activity, Zap, Thermometer, Vibrate, Plug, Settings, Power } from "lucide-react";
// import MenuBar from "./components/MenuBar";

// Chart.register(
//   LineController,
//   LineElement,
//   PointElement,
//   LinearScale,
//   CategoryScale,
//   Title,
//   Tooltip,
//   Legend,
//   Filler
// );

// const maxDataPoints = 200;

// const App: React.FC = () => {
//   const [status, setStatus] = useState("Disconnected");
//   const [ports, setPorts] = useState<string[]>([]);
//   const [selectedPort, setSelectedPort] = useState("");
//   const [baudRate, setBaudRate] = useState(9600);
//   const [isConnected, setIsConnected] = useState(false);

//   const [dataBuffers, setDataBuffers] = useState({
//     voltage: [] as number[],
//     current: [] as number[],
//     temperature: [] as number[],
//     vibration: [] as number[],
//   });

//   const chartRefs = useRef({
//     voltage: null,
//     current: null,
//     temperature: null,
//     vibration: null,
//   });

//   const fetchPorts = async () => {
//     const availablePorts = await window.ipcRenderer.invoke("list-ports");
//     setPorts(availablePorts);
//     if (availablePorts.length > 0 && !selectedPort) {
//       setSelectedPort(availablePorts[0]);
//     }
//   };

//   useEffect(() => {
//     fetchPorts();
//   }, []);

//   // --- Chart Initialization ---
//   const initializeCharts = () => {
//     const chartIds = ["voltage", "current", "temperature", "vibration"];
//     const chartColors = {
//       voltage: "#3b82f6",
//       current: "#22c55e",
//       temperature: "#f97316",
//       vibration: "#a855f7",
//     };

//     chartIds.forEach((id) => {
//       const canvas = document.getElementById(`${id}Chart`) as HTMLCanvasElement;
//       if (!canvas) return;
//       if (chartRefs.current[id]) chartRefs.current[id].destroy();

//       chartRefs.current[id] = new Chart(canvas, {
//         type: "line",
//         data: {
//           labels: [],
//           datasets: [
//             {
//               label: id,
//               data: [],
//               borderColor: chartColors[id],
//               backgroundColor: `${chartColors[id]}40`,
//               tension: 0.8,
//               fill: true,
//               pointRadius: 0,
//             },
//           ],
//         },
//    options: {
//   responsive: true,
//   maintainAspectRatio: false, // <-- make chart fill container
//   animation: false,
//   plugins: { legend: { display: false } },
//   scales: {
//     x: { ticks: { color: "#aaa" }, grid: { color: "#333" } },
//     y: { ticks: { color: "#aaa" }, grid: { color: "#333" } },
//   },
// },

//       });
//     });
//   };

//   useEffect(() => {
//     initializeCharts();
//   }, []);

//   // --- Serial Data Listener ---
//   useEffect(() => {
//     const handleSerialData = (data) => {
//       setDataBuffers((prev) => {
//         const newBuffers = { ...prev };
//         Object.entries(data).forEach(([key, value]) => {
//           if (!isNaN(value)) {
//             newBuffers[key] = [...prev[key], value].slice(-maxDataPoints);
//             const chart = chartRefs.current[key];
//             if (chart) {
//               chart.data.datasets[0].data = newBuffers[key];
//               chart.data.labels = newBuffers[key].map((_, i) => i);
//               chart.update("none");
//             }
//           }
//         });
//         return newBuffers;
//       });
//     };

//     window.serialAPI.onData(handleSerialData);
//   }, []);

//   const handleConnect = async () => {
//     const result = await window.ipcRenderer.invoke("open-port", selectedPort, baudRate);
//     if (result.success) {
//       setStatus(`Connected to ${selectedPort}`);
//       setIsConnected(true);
//       initializeCharts();
//     } else {
//       setStatus(`Error: ${result.error}`);
//       setIsConnected(false);
//     }
//   };

//   const handleDisconnect = async () => {
//     await window.ipcRenderer.invoke("close-port");
//     setStatus("Disconnected");
//     setIsConnected(false);
//   };

//   return (
//     <div className="min-h-screen min-w-screen flex bg-gradient-to-br from-gray-950 via-gray-900 to-black text-white">
//       {/* --- Sidebar --- */}
//       <aside className="w-64 bg-gray-900/60 backdrop-blur-xl border-r border-gray-700 flex flex-col items-center py-8 space-y-8 shadow-lg">
//         {/* <h1 className="text-sm font-bold text-blue-400">MachineGuard</h1> */}
//         <div className="flex flex-col gap-4 w-full px-6">
//           <button
//             className={`flex items-center gap-3 px-4 py-2 rounded-lg transition ${
//               isConnected ? "bg-green-600/40" : "bg-gray-800 hover:bg-gray-700"
//             }`}
//             onClick={isConnected ? handleDisconnect : handleConnect}
//           >
//             {isConnected ? <Power size={18} /> : <Plug size={18} />}
//             {isConnected ? "Disconnect" : "Connect"}
//           </button>

//           <div className="flex flex-col gap-2">
//             <label className="text-xs text-gray-400">Port</label>
//             <select
//               value={selectedPort}
//               onChange={(e) => setSelectedPort(e.target.value)}
//               className="bg-gray-800 p-2 rounded-lg text-sm"
//             >
//               {ports.length ? (
//                 ports.map((p) => <option key={p}>{p}</option>)
//               ) : (
//                 <option>No Ports</option>
//               )}
//             </select>
//           </div>

//           <div className="flex flex-col gap-2">
//             <label className="text-xs text-gray-400">Baud Rate</label>
//             <select
//               value={baudRate}
//               onChange={(e) => setBaudRate(Number(e.target.value))}
//               className="bg-gray-800 p-2 rounded-lg text-sm"
//             >
//               {[9600, 19200, 38400, 57600, 115200].map((rate) => (
//                 <option key={rate}>{rate}</option>
//               ))}
//             </select>
//           </div>

//           <button className="flex items-center gap-3 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition">
//             <Settings size={18} />
//             Settings
//           </button>
//         </div>

//         <div className="mt-auto text-sm text-gray-400">
//           <span className={`inline-block w-2 h-2 rounded-full mr-2 ${isConnected ? "bg-green-500" : "bg-red-500"}`}></span>
//           {status}
//         </div>
//       </aside>

//       {/* --- Main Dashboard --- */}
//       <main className="flex-1 p-8 overflow-y-auto">
//         <h2 className="text-3xl font-bold mb-8 text-center bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
//           Machine Health Dashboard
//         </h2>

//         {/* Metric Cards */}
//         <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
//           <MetricCard title="Voltage" value={dataBuffers.voltage.at(-1)} unit="V" icon={<Zap />} color="blue" />
//           <MetricCard title="Current" value={dataBuffers.current.at(-1)} unit="A" icon={<Activity />} color="green" />
//           <MetricCard title="Temperature" value={dataBuffers.temperature.at(-1)} unit="°C" icon={<Thermometer />} color="orange" />
//           <MetricCard title="Vibration" value={dataBuffers.vibration.at(-1)} unit="Hz" icon={<Vibrate />} color="purple" />
//         </div>

//         {/* Charts */}
//         <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
//           <ChartCard title="Voltage Trend" id="voltageChart" />
//           <ChartCard title="Current Trend" id="currentChart" />
//           <ChartCard title="Temperature Trend" id="temperatureChart" />
//           <ChartCard title="Vibration Trend" id="vibrationChart" />
//         </div>
//       </main>
//     </div>
//   );
// };

// const MetricCard = ({ title, value, unit, icon, color }) => (
//   <div
//     className={`relative bg-gray-900/70 backdrop-blur-xl border border-${color}-500/40 rounded-xl p-4 shadow-lg hover:shadow-${color}-500/30 transition-all duration-300`}
//   >
//     <div className="flex items-center justify-between mb-3">
//       <span className="text-gray-400 text-sm">{title}</span>
//       <div className={`text-${color}-400`}>{icon}</div>
//     </div>
//     <div className="text-3xl font-bold">
//       {value ? value.toFixed(2) : "—"} <span className="text-lg text-gray-400">{unit}</span>
//     </div>
//   </div>
// );

// const ChartCard = ({ title, id }) => (
//   <div className="bg-gray-900/80 rounded-xl p-4 shadow-lg border border-gray-700 hover:border-gray-500 transition flex-col">
//     <h3 className="text-gray-300 mb-2 text-lg font-semibold">{title}</h3>
//     <div className=" w-full h-50" >
//       <canvas
//         id={id}
//         style={{ width: "100%", height: 10 }}
//       ></canvas>
//     </div>
//   </div>
// );


// export default App;












/* eslint-disable */
/* @ts-nocheck */

import React, { useState, useEffect, useRef } from "react";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Activity, Zap, Thermometer, Vibrate, Plug, Settings, Power } from "lucide-react";
import MenuBar from "./components/MenuBar";

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

const maxDataPoints = 200;

// --- Threshold limits ---
const thresholds = {
  voltage: 150, // example: V
  current: 10,  // example: A
  temperature: 60, // °C
  vibration: 1,  // Hz
};

const App: React.FC = () => {
  const [status, setStatus] = useState("Disconnected");
  const [ports, setPorts] = useState<string[]>([]);
  const [selectedPort, setSelectedPort] = useState("");
  const [baudRate, setBaudRate] = useState(9600);
  const [isConnected, setIsConnected] = useState(false);

  const [dataBuffers, setDataBuffers] = useState({
    voltage: [] as number[],
    current: [] as number[],
    temperature: [] as number[],
    vibration: [] as number[],
  });

  const chartRefs = useRef({
    voltage: null,
    current: null,
    temperature: null,
    vibration: null,
  });

  const fetchPorts = async () => {
    const availablePorts = await window.ipcRenderer.invoke("list-ports");
    setPorts(availablePorts);
    if (availablePorts.length > 0 && !selectedPort) {
      setSelectedPort(availablePorts[0]);
    }
  };

  useEffect(() => {
    fetchPorts();
  }, []);

  // --- Chart Initialization ---
  const initializeCharts = () => {
    const chartIds = ["voltage", "current", "temperature", "vibration"];
    const chartColors = {
      voltage: "#3b82f6",
      current: "#22c55e",
      temperature: "#f97316",
      vibration: "#a855f7",
    };

    chartIds.forEach((id) => {
      const canvas = document.getElementById(`${id}Chart`) as HTMLCanvasElement;
      if (!canvas) return;
      if (chartRefs.current[id]) chartRefs.current[id].destroy();

      chartRefs.current[id] = new Chart(canvas, {
        type: "line",
        data: {
          labels: [],
          datasets: [
            {
              label: id,
              data: [],
              borderColor: chartColors[id],
              backgroundColor: `${chartColors[id]}40`,
              tension: 0.8,
              fill: true,
              pointRadius: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: "#aaa" }, grid: { color: "#333" } },
            y: { ticks: { color: "#aaa" }, grid: { color: "#333" } },
          },
        },
      });
    });
  };

  useEffect(() => {
    initializeCharts();
  }, []);

  // --- Serial Data Listener ---
  useEffect(() => {
    const handleSerialData = (data) => {
      setDataBuffers((prev) => {
        const newBuffers = { ...prev };
        Object.entries(data).forEach(([key, value]) => {
          if (!isNaN(value)) {
            newBuffers[key] = [...prev[key], value].slice(-maxDataPoints);
            const chart = chartRefs.current[key];
            if (chart) {
              chart.data.datasets[0].data = newBuffers[key];
              chart.data.labels = newBuffers[key].map((_, i) => i);
              chart.update("none");
            }
          }
        });
        return newBuffers;
      });
    };

    window.serialAPI.onData(handleSerialData);
  }, []);

  const handleConnect = async () => {
    const result = await window.ipcRenderer.invoke("open-port", selectedPort, baudRate);
    if (result.success) {
      setStatus(`Connected to ${selectedPort}`);
      setIsConnected(true);
      initializeCharts();
    } else {
      setStatus(`Error: ${result.error}`);
      setIsConnected(false);
    }
  };

  const handleDisconnect = async () => {
    await window.ipcRenderer.invoke("close-port");
    setStatus("Disconnected");
    setIsConnected(false);
  };

  return (
    <div className="min-h-screen min-w-screen flex bg-gradient-to-br from-gray-950 via-gray-900 to-black text-white">
      {/* --- Sidebar --- */}
      <aside className="w-64 bg-gray-900/60 backdrop-blur-xl border-r border-gray-700 flex flex-col items-center py-8 space-y-8 shadow-lg">
        <div className="flex flex-col gap-4 w-full px-6">
          <button
            className={`flex items-center gap-3 px-4 py-2 rounded-lg transition ${
              isConnected ? "bg-green-600/40" : "bg-gray-800 hover:bg-gray-700"
            }`}
            onClick={isConnected ? handleDisconnect : handleConnect}
          >
            {isConnected ? <Power size={18} /> : <Plug size={18} />}
            {isConnected ? "Disconnect" : "Connect"}
          </button>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-gray-400">Port</label>
            <select
              value={selectedPort}
              onChange={(e) => setSelectedPort(e.target.value)}
              className="bg-gray-800 p-2 rounded-lg text-sm"
            >
              {ports.length ? (
                ports.map((p) => <option key={p}>{p}</option>)
              ) : (
                <option>No Ports</option>
              )}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-gray-400">Baud Rate</label>
            <select
              value={baudRate}
              onChange={(e) => setBaudRate(Number(e.target.value))}
              className="bg-gray-800 p-2 rounded-lg text-sm"
            >
              {[9600, 19200, 38400, 57600, 115200].map((rate) => (
                <option key={rate}>{rate}</option>
              ))}
            </select>
          </div>

          <button className="flex items-center gap-3 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition">
            <Settings size={18} />
            Settings
          </button>
        </div>

        <div className="mt-auto text-sm text-gray-400">
          <span
            className={`inline-block w-2 h-2 rounded-full mr-2 ${
              isConnected ? "bg-green-500" : "bg-red-500"
            }`}
          ></span>
          {status}
        </div>
      </aside>

      {/* --- Main Dashboard --- */}
      <main className="flex-1 p-8 overflow-y-auto">
        <h2 className="text-3xl font-bold mb-8 text-center bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          Machine Health Dashboard
        </h2>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
          <MetricCard title="Voltage" value={dataBuffers.voltage.at(-1)} unit="V" icon={<Zap />} color="blue" threshold={thresholds.voltage} />
          <MetricCard title="Current" value={dataBuffers.current.at(-1)} unit="A" icon={<Activity />} color="green" threshold={thresholds.current} />
          <MetricCard title="Temperature" value={dataBuffers.temperature.at(-1)} unit="°C" icon={<Thermometer />} color="orange" threshold={thresholds.temperature} />
          <MetricCard title="Vibration" value={dataBuffers.vibration.at(-1)} unit="Hz" icon={<Vibrate />} color="purple" threshold={thresholds.vibration} />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ChartCard title="Voltage Trend" id="voltageChart" />
          <ChartCard title="Current Trend" id="currentChart" />
          <ChartCard title="Temperature Trend" id="temperatureChart" />
          <ChartCard title="Vibration Trend" id="vibrationChart" />
        </div>
      </main>
    </div>
  );
};

// --- Metric Card with threshold ---
// const MetricCard = ({ title, value, unit, icon, color, threshold }) => {
//   const isOverThreshold = value && value > threshold;

//   return (
//     <div
//       className={`relative bg-gray-900/70 backdrop-blur-xl border rounded-xl p-4 shadow-lg transition-all duration-500
//       ${isOverThreshold ? "border-red-500 scale-105 animate-pulse bg-red-900/40" : `border-${color}-500/40 hover:shadow-${color}-500/30`}
//       `}
//     >
//       <div className="flex items-center justify-between mb-3">
//         <span className="text-gray-400 text-sm">{title}</span>
//         <div className={`text-${color}-400`}>{icon}</div>
//       </div>
//       <div className="text-3xl font-bold">
//         {value ? value.toFixed(2) : "—"}{" "}
//         <span className="text-lg text-gray-400">{unit}</span>
//       </div>
//     </div>
//   );
// };



const MetricCard = ({ title, value, unit, icon, color, threshold }) => {
  const isOverThreshold = value && value > threshold;

  // Custom warning messages
  const warningMessages = {
    Voltage: "⚠️ Critical Voltage Readings",
    Current: "⚠️ Current Overload Detected",
    Temperature: "⚠️ Over Temperature Alert",
    Vibration: "⚠️ Excessive Vibration Detected",
  };

  return (
    <div
      className={`relative bg-gray-900/70 backdrop-blur-xl border rounded-xl p-4 shadow-lg transition-all duration-500
      ${isOverThreshold ? "border-red-500 scale-105 animate-pulse bg-red-900/40" : `border-${color}-500/40 hover:shadow-${color}-500/30`}
      `}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-gray-400 text-sm">{title}</span>
        <div className={`text-${color}-400`}>{icon}</div>
      </div>

      <div className="text-3xl font-bold mb-2">
        {value ? value.toFixed(2) : "—"}{" "}
        <span className="text-lg text-gray-400">{unit}</span>
      </div>

      {/* --- Warning Message (bottom) --- */}
      {isOverThreshold && (
        <div className="mt-2 text-center animate-fade-in">
          <span className="text-red-400 text-sm font-semibold drop-shadow-md">
            {warningMessages[title] || "⚠️ Critical Value Detected"}
          </span>
        </div>
      )}
    </div>
  );
};



// --- Chart Card ---
const ChartCard = ({ title, id }) => (
  <div className="bg-gray-900/80 rounded-xl p-4 shadow-lg border border-gray-700 hover:border-gray-500 transition flex flex-col">
    <h3 className="text-gray-300 mb-2 text-lg font-semibold">{title}</h3>
    <div className="w-full h-64">
      <canvas id={id} className="w-full h-full"></canvas>
    </div>
  </div>
);

export default App;
