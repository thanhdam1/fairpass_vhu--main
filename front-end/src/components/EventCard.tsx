import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
} from "@mysten/dapp-kit";
import { PACKAGE_ID, TREASURY_ID } from "../constants";

interface EventCardProps {
  eventId: string;
  name: string;
  description: string;
  venue: string;
  date: number;
  ticketPrice: number;
  maxTickets: number;
  ticketsSold: number;
  organizer: string;
  isActive: boolean;
  onPurchase?: () => void;
}

function EventCard({
  eventId,
  name,
  description,
  venue,
  date,
  ticketPrice,
  maxTickets,
  ticketsSold,
  organizer,
  isActive,
  onPurchase,
}: EventCardProps) {
  const account = useCurrentAccount();
  const [isBuying, setIsBuying] = useState(false);
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const suiClient = useSuiClient();

  const MAX_U64 = 18446744073709551615n;

  // Safe calculations with validation
  const availableTickets = Math.max(
    0,
    Math.min(maxTickets - ticketsSold, maxTickets)
  );
  const eventDate = new Date(Math.min(date * 1000, Number(MAX_U64)) * 1000); // Prevent invalid dates
  const isPastEvent = eventDate < new Date();

  // Validate eventId format (should be hex string)
  const isValidEventId =
    eventId &&
    typeof eventId === "string" &&
    /^0x[0-9a-fA-F]{64}$/.test(eventId);

  // Validate ticket price (should be positive and within u64)
  const isValidPrice =
    typeof ticketPrice === "number" &&
    ticketPrice > 0 &&
    ticketPrice <= Number(MAX_U64);

  const handleBuyTicket = async () => {
    if (!account) {
      alert("Please connect your wallet first.");
      return;
    }

    // Additional validations
    if (!isValidEventId) {
      alert("Invalid event ID");
      return;
    }

    if (!isValidPrice) {
      alert("Invalid ticket price");
      return;
    }

    if (!isActive) {
      alert("Event is not active");
      return;
    }

    if (isPastEvent) {
      alert("Event has already passed");
      return;
    }

    if (availableTickets <= 0) {
      alert("No tickets available");
      return;
    }

    setIsBuying(true);
    try {
      // Use the hardcoded Treasury ID
      const treasuryId = TREASURY_ID;

      // Validate that the event object exists
      try {
        const eventObj = await suiClient.getObject({
          id: eventId,
          options: { showContent: true },
        });
        if (!eventObj.data) {
          throw new Error("Event object not found");
        }
        console.log("Event object found:", eventId);
      } catch (error) {
        console.error("Error validating event object:", error);
        throw new Error("Invalid event object");
      }

      // Validate that the treasury object exists
      try {
        const treasuryObj = await suiClient.getObject({
          id: treasuryId,
          options: { showContent: true },
        });
        if (!treasuryObj.data) {
          throw new Error("Treasury object not found during validation");
        }
        console.log("Treasury object found:", treasuryId);
      } catch (error) {
        console.error("Error validating treasury object:", error);
        throw new Error("Invalid treasury object");
      }

      // Safe payment amount calculation
      const paymentAmount = BigInt(Math.floor(ticketPrice));

      // Final validation
      if (paymentAmount <= 0n || paymentAmount > MAX_U64) {
        throw new Error("Invalid payment amount");
      }

      const tx = new Transaction();

      // Split payment for ticket purchase
      const [payment] = tx.splitCoins(tx.gas, [paymentAmount]);

      // Call buy_event_ticket function
      tx.moveCall({
        package: PACKAGE_ID,
        module: "contract",
        function: "buy_event_ticket",
        arguments: [
         tx.object(eventId), // event (validated object ID)
          payment, // payment (validated u64)
        ],
      });

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result) => {
            console.log("Ticket purchased successfully", result);
            alert("Ticket purchased successfully!");
            onPurchase?.();
          },
          onError: (error) => {
            console.error("Error purchasing ticket:", error);
            alert("Failed to purchase ticket. Please try again.");
          },
        }
      );
    } catch (error) {
      console.error("Error purchasing ticket:", error);
      alert(
        `Failed to purchase ticket: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsBuying(false);
    }
  };

  return (
    <div
      className={`bg-gradient-to-br rounded-xl p-6 border transition-all ${
        isActive
          ? "from-green-900/30 to-blue-900/30 border-green-500/30"
          : "from-gray-900/30 to-gray-800/30 border-gray-500/30"
      }`}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-white mb-1">{name}</h3>
          <p className="text-sm text-gray-400">{description}</p>
        </div>
        {!isActive && (
          <span className="px-2 py-1 bg-red-600 text-white text-xs rounded-full">
            Inactive
          </span>
        )}
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center space-x-2 text-sm text-gray-300">
          <span>{venue}</span>
        </div>

        <div className="flex items-center space-x-2 text-sm text-gray-300">
          <span>
            {eventDate.toLocaleDateString()} at {eventDate.toLocaleTimeString()}
          </span>
        </div>

        <div className="flex items-center space-x-2 text-sm text-gray-300">
          <span>
            {ticketsSold}/{maxTickets} tickets sold
          </span>
        </div>

        <div className="flex items-center space-x-2 text-sm text-yellow-400">
          <span>
            {isValidPrice
              ? (ticketPrice / 1_000_000_000).toFixed(2)
              : "Invalid Price"}{" "}
            SUI
          </span>
        </div>
      </div>

      <div className="text-xs text-gray-500 mb-4">
        Organizer: {organizer.slice(0, 6)}...{organizer.slice(-4)}
      </div>

      {account &&
      isActive &&
      !isPastEvent &&
      availableTickets > 0 &&
      isValidEventId &&
      isValidPrice ? (
        <button
          onClick={handleBuyTicket}
          disabled={isBuying}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-semibold py-2 px-4 rounded-md transition-colors flex items-center justify-center space-x-2"
        >
          {isBuying ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Buying...</span>
            </>
          ) : (
            <span>
              Buy Ticket ({(ticketPrice / 1_000_000_000).toFixed(2)} SUI)
            </span>
          )}
        </button>
      ) : (
        <div className="text-center text-gray-400 text-sm">
          {isPastEvent
            ? "Event has passed"
            : availableTickets === 0
            ? "Sold out"
            : !isActive
            ? "Event inactive"
            : !isValidEventId
            ? "Invalid event data"
            : !isValidPrice
            ? "Invalid price data"
            : "Connect wallet to buy"}
        </div>
      )}
    </div>
  );
}

export default EventCard;
