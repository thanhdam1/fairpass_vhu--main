import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClientQuery } from "@mysten/dapp-kit";
import { PACKAGE_ID, MARKETPLACE_ID } from "../constants";
import CheckInButton from "./CheckInButton";

interface TicketCardProps {
  ticketId: string;
  code: string;
  eventName: string;
  owner: string;
  isListed?: boolean;
  eventId?: string;
  organizerAddress?: string;
  onPurchase?: () => void;
  onNavigateToMarketplace?: () => void;
}

export default function TicketCard({
  ticketId,
  code,
  eventName,
  owner,
  isListed = false,
  eventId,
  organizerAddress,
  onPurchase,
  onNavigateToMarketplace,
}: TicketCardProps) {
  const account = useCurrentAccount();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();

  const [listingPrice, setListingPrice] = useState("");
  const [isListing, setIsListing] = useState(false);
  const [showQR, setShowQR] = useState(false);

  // Check if ticket is checked in
  const { data: checkInRecords } = useSuiClientQuery(
    "getOwnedObjects",
    {
      owner: account?.address || "",
      filter: {
        StructType: `${PACKAGE_ID}::contract::CheckInRecord`,
      },
      options: { showContent: true },
    },
    { enabled: !!account }
  );

  const isCheckedIn = checkInRecords?.data?.some((obj) => {
    const content = obj.data?.content;
    if (content?.dataType === "moveObject") {
      const fields = content.fields as any;
      return fields.ticket_id === ticketId;
    }
    return false;
  });

  const handleListTicket = async () => {
    if (!listingPrice) return;

    // Validate input
    if (!/^\d{1,5}(\.\d{1,2})?$/.test(listingPrice)) {
      alert("Invalid price format.");
      return;
    }

    const floatPrice = parseFloat(listingPrice);
    if (floatPrice < 0.01 || floatPrice > 18446.74) {
      alert("Price must be between 0.01 and 18446.74 SUI");
      return;
    }

    // Convert to Mist using BigInt for proper u64 handling
    const mist = BigInt(Math.floor(floatPrice * 1_000_000_000));

    if (mist <= 0n || mist > 18446744073709551615n) {
      alert("Invalid price in Mist.");
      return;
    }

    setIsListing(true);
    try {
      console.log(ticketId);
      console.log(mist);
      console.log(MARKETPLACE_ID);
      const tx = new Transaction();
      console.log("About to send u64:", mist);
      tx.moveCall({
        package: PACKAGE_ID,
        module: "contract",
        function: "list_ticket",
        arguments: [
          tx.object(MARKETPLACE_ID),
          tx.object(ticketId),
          tx.pure.u64(Number(mist))
        ],
      });

      signAndExecute(
        { transaction: tx },
        {
          onSuccess: () => {
            alert("Ticket listed successfully!");
            setListingPrice("");
            onPurchase?.();
          },
          onError: (err) => {
            console.error(err);
            alert("Failed to list ticket.");
          },
        }
      );
    } catch (err) {
      console.error(err);
      alert("Failed to list ticket.");
    } finally {
      setIsListing(false);
    }
  };

  const generateQRCode = (code: string) =>
    `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
      code
    )}`;


     return (
    <div className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 rounded-xl p-6 border border-blue-500/30 hover:border-blue-400/50 transition-colors">
      <div className="space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-xl font-bold text-blue-300 mb-2">{eventName}</h3>
            <p className="text-sm text-gray-400">Ticket Code: {code}</p>
          </div>
          <div className="flex flex-col space-y-1">
            {isCheckedIn && (
              <span className="px-2 py-1 bg-green-600 text-white text-xs rounded-full">
                ✓ Checked In
              </span>
            )}
            {isListed && (
              <button
                onClick={onNavigateToMarketplace}
                className="px-2 py-1 bg-orange-600 hover:bg-orange-700 text-white text-xs rounded-full transition-colors cursor-pointer"
                title="Click to view in Marketplace"
              >
                Listed for Sale
              </button>
            )}
          </div>
        </div>

        {showQR && (
          <div className="text-center space-y-2">
            <div className="bg-white p-4 rounded-lg inline-block">
              <img
                src={generateQRCode(code)}
                alt={`QR Code for ${code}`}
                className="w-32 h-32"
              />
            </div>
            <p className="text-sm text-green-400">Ready for scanning!</p>
          </div>
        )}

        <div className="space-y-3">
          {/* Only show listing functionality if user owns the ticket and it's not checked in */}
          {account && owner === account?.address && !isCheckedIn && (
            <>
              {!showQR && !isListed && (
                <div className="space-y-2">
                  <div className="bg-green-900/30 border border-green-600/50 rounded-lg p-2 mb-2">
                    <p className="text-xs text-green-300 text-center font-semibold">
                      Tickets bought from Marketplace can be resold at any price
                    </p>
                    <p className="text-xs text-green-400 text-center mt-1">
                      Enter price and click "Resell Ticket" to resell
                    </p>
                  </div>
                  <input
                    type="text"
                    placeholder="Enter reselling price (SUI)"
                    value={listingPrice}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Allow only valid decimal numbers and limit to max SUI
                      if (value === '' || (/^\d*\.?\d*$/.test(value) && parseFloat(value || '0') <= 18446.74)) {
                        setListingPrice(value);
                      }
                    }}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-400 focus:outline-none"
                  />
                  <button
                    onClick={handleListTicket}
                    disabled={isListing || !listingPrice}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                  >
                    {isListing ? "Listing for sale..." : "Resell Ticket"}
                  </button>
                </div>
              )}

              {isListed && (
                <div className="space-y-2">
                  <div className="text-center py-2">

                      <input
                    type="text"
                    placeholder="Enter reselling price (SUI)"
                    value={listingPrice}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Allow only valid decimal numbers and limit to max SUI
                      if (value === '' || (/^\d*\.?\d*$/.test(value) && parseFloat(value || '0') <= 18446.74)) {
                        setListingPrice(value);
                      }
                    }}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-400 focus:outline-none"
                  />
                  <button
                    onClick={handleListTicket}
                    disabled={isListing || !listingPrice}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                  >
                    {isListing ? "Listing for sale..." : "Resell Ticket"}
                  </button>

                  </div>
                </div>
              )}
            </>
          )}
          <button
            onClick={() => setShowQR(!showQR)}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
          >
            {showQR ? "Hide QR Code" : "Show QR Code"}
          </button>

          {eventId && organizerAddress && !isCheckedIn && (
            <CheckInButton
              ticketId={ticketId}
              eventId={eventId}
              organizerAddress={organizerAddress}
              onCheckIn={onPurchase}
            />
          )}
        </div>

        <div className="text-xs text-gray-500 pt-2 border-t border-gray-700">
          <p>ID: {ticketId.slice(0, 8)}...{ticketId.slice(-6)}</p>
          <p>Owner: {owner.slice(0, 6)}...{owner.slice(-4)}</p>
        </div>
      </div>
    </div>
  );
}
