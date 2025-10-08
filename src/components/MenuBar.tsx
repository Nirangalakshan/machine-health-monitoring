/* eslint-disable */
import React from "react";
import { Power, Plug, Settings, FileText, X } from "lucide-react"; // modern icons

const MenuBar = ({ onConnect, onDisconnect, onSettings, onExit, isConnected }) => {
  return (
    <div className="w-full h-12 flex items-center justify-between bg-gray-900 text-gray-200 px-4 shadow-md select-none">
      {/* Left side - app title */}
      <div className="flex items-center gap-3 font-semibold text-lg tracking-wide">
        <Plug className="w-5 h-5 text-green-400" />
        <span>Device Monitor</span>
      </div>

      {/* Right side - menu buttons */}
      <div className="flex items-center gap-4">
        <button
          onClick={isConnected ? onDisconnect : onConnect}
          className={`flex items-center gap-2 px-3 py-1 rounded-md text-sm font-medium transition ${
            isConnected
              ? "bg-red-600 hover:bg-red-700 text-white"
              : "bg-green-600 hover:bg-green-700 text-white"
          }`}
        >
          {isConnected ? (
            <>
              <Power className="w-4 h-4" /> Disconnect
            </>
          ) : (
            <>
              <Plug className="w-4 h-4" /> Connect
            </>
          )}
        </button>

        <button
          onClick={onSettings}
          className="flex items-center gap-2 px-3 py-1 rounded-md hover:bg-gray-700 transition"
        >
          <Settings className="w-4 h-4" />
          Settings
        </button>

        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3 py-1 rounded-md hover:bg-gray-700 transition"
        >
          <X className="w-4 h-4" />
          Exit
        </button>
      </div>
    </div>
  );
};

export default MenuBar;
