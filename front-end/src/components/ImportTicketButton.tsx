import { useState, useEffect } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useSignAndExecuteTransaction, useSuiClient } from "@mysten/dapp-kit";
import { PACKAGE_ID, TREASURY_ID, TICKET_PRICE } from "../constants";

interface ImportTicketButtonProps {
  onSuccess?: () => void;
}

export default function ImportTicketButton({ onSuccess }: ImportTicketButtonProps) {
  const [ticketCode, setTicketCode] = useState("");
  const [eventName, setEventName] = useState("");
  const [price, setPrice] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [marketplaceId, setMarketplaceId] = useState<string | null>(null);
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const suiClient = useSuiClient();

  useEffect(() => {
    const fetchMarketplaceId = async () => {
      try {
        const objects = await suiClient.getOwnedObjects({
          owner: "0x0000000000000000000000000000000000000000000000000000000000000000",
        });
        const marketplace = objects.data.find((obj) => obj.data?.type === `${PACKAGE_ID}::contract::Marketplace`);
        setMarketplaceId(marketplace?.data?.objectId || null);
      } catch (error) {
        console.error("Error fetching marketplace ID:", error);
      }
    };
    fetchMarketplaceId();
  }, [suiClient]);

  const handleImportTicket = async () => {
    if (!ticketCode.trim() || !eventName.trim() || !price.trim()) {
      alert("Please enter ticket code, event name, and price");
      return;
    }

    const priceValue = parseFloat(price);
    if (isNaN(priceValue) || priceValue <= 0 || priceValue > 18446.74) {
      alert("Please enter a valid price between 0 and 18446.74 SUI");
      return;
    }

    if (!marketplaceId) {
      alert("Marketplace not found. Please try again.");
      return;
    }

    setIsImporting(true);
    try {
      const tx = new Transaction();

      // Split payment for ticket import
      const [payment] = tx.splitCoins(tx.gas, [TICKET_PRICE]);

      // Call import_ticket function
      tx.moveCall({
        package: PACKAGE_ID,
        module: "contract",
        function: "import_ticket",
        arguments: [
          tx.object(TREASURY_ID), // treasury
          tx.object(marketplaceId), // marketplace
          tx.pure.string(ticketCode), // ticket_code
          tx.pure.string(eventName), // event_name
          tx.pure.u64(Math.floor(priceValue * 1_000_000_000)), // price in MIST
          payment, // payment
        ],
      });

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result) => {
            console.log("Ticket imported successfully", result);
            setTicketCode("");
            setEventName("");
            setPrice("");
            onSuccess?.();
          },
          onError: (error) => {
            console.error("Error importing ticket:", error);
            alert("Failed to import ticket. Please try again.");
          },
        }
      );
    } catch (error) {
      console.error("Error importing ticket:", error);
      alert("Failed to import ticket. Please try again.");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-green-900/30 to-blue-900/30 rounded-xl p-6 border border-green-500/30">
      <div className="space-y-4">
        <div className="text-center">
          <h3 className="text-xl font-bold text-green-300 mb-2">Import Ticket</h3>
          <p className="text-sm text-gray-400">
            Enter your ticket code from email to import it to blockchain
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Cost: {TICKET_PRICE / 1000000000} SUI
          </p>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="Ticket Code (from email)"
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value)}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-green-400 focus:outline-none"
          />

          <input
            type="text"
            placeholder="Event Name"
            value={eventName}
            onChange={(e) => setEventName(e.target.value)}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-green-400 focus:outline-none"
          />

          <input
            type="number"
            step="0.01"
            placeholder="Selling Price (SUI)"
            value={price}
            onChange={(e) => {
              const value = e.target.value;
              if (value === '' || (/^\d*\.?\d*$/.test(value) && parseFloat(value) <= 18446.74)) {
                setPrice(value);
              }
            }}
            min="0"
            max="18446.74"
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-green-400 focus:outline-none"
          />

          <button
            onClick={handleImportTicket}
            disabled={isImporting || !ticketCode.trim() || !eventName.trim() || !price.trim()}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
          >
            {isImporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Importing...</span>
              </>
            ) : (
              <span>Import Ticket</span>
            )}
          </button>
        </div>

        <div className="text-xs text-gray-500 text-center">
          <p>Make sure your ticket code is correct</p>
          <p>This will mint your ticket as an NFT on Sui blockchain</p>
        </div>
      </div>
    </div>
  );
}
