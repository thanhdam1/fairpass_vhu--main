import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useCurrentAccount, useSignAndExecuteTransaction } from "@mysten/dapp-kit";
import { PACKAGE_ID } from "../constants";

interface CheckInButtonProps {
  ticketId: string;
  eventId: string;
  organizerAddress: string;
  onCheckIn?: () => void;
}

function CheckInButton({ ticketId, eventId, organizerAddress, onCheckIn }: CheckInButtonProps) {
  const account = useCurrentAccount();
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();

  const isAuthorized = account?.address === organizerAddress;

  const handleCheckIn = async () => {
    if (!isAuthorized) {
      alert("Only event organizer can check in tickets");
      return;
    }

    setIsCheckingIn(true);
    try {
      const tx = new Transaction();

      // Call check_in_ticket function
      tx.moveCall({
        package: PACKAGE_ID,
        module: "contract",
        function: "check_in_ticket",
        arguments: [
          tx.object(ticketId), // ticket (mutable reference)
          tx.object(eventId), // event
          tx.pure.address(organizerAddress), // staff_address
          tx.object("0x6"), // clock object
        ],
      });

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result) => {
            console.log("Ticket checked in successfully:", result);
            alert("Ticket checked in successfully!");
            onCheckIn?.();
          },
          onError: (error) => {
            console.error("Error checking in ticket:", error);
            alert("Failed to check in ticket. Please try again.");
          },
        }
      );
    } catch (error) {
      console.error("Error checking in ticket:", error);
      alert("Failed to check in ticket. Please try again.");
    } finally {
      setIsCheckingIn(false);
    }
  };

  if (!isAuthorized) {
    return null; // Don't show button if not authorized
  }

  return (
    <button
      onClick={handleCheckIn}
      disabled={isCheckingIn}
      className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
    >
      {isCheckingIn ? (
        <>
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          <span>Checking In...</span>
        </>
      ) : (
        <span>✓ Check In Ticket</span>
      )}
    </button>
  );
}

export default CheckInButton;
