import { useState, useEffect } from "react";
import { Transaction } from "@mysten/sui/transactions";
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
  useSuiClientQuery,
} from "@mysten/dapp-kit";
import { MARKETPLACE_ID, PACKAGE_ID } from "../constants";

interface ListedTicket {
  ticketId: string; // UID of ticket
  code: string; // QR code / ticket code
  eventName: string; // Event name
  seller: string; // seller address
  price: number; // price in SUI
}

export default function Marketplace() {
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const [tickets, setTickets] = useState<ListedTicket[]>([]);
  const [isBuying, setIsBuying] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    eventName: '',
    minPrice: '',
    maxPrice: '',
    seller: '',
  });
  // Get Marketplace object to get table ID
  const { data: marketplace } = useSuiClientQuery(
    "getObject",
    { id: MARKETPLACE_ID || "", options: { showContent: true } },
    { enabled: !!MARKETPLACE_ID }
  );

  // Get table ID from marketplace
  const tableId =
    marketplace?.data?.content?.dataType === "moveObject"
      ? (marketplace.data.content.fields as any).listings?.fields?.id?.id
      : undefined;

  // Query all dynamic fields of the table
  const { data: dynamicFields } = useSuiClientQuery(
    "getDynamicFields",
    { parentId: tableId || "" },
    { enabled: !!tableId }
  );

  // Fetch each ticket from dynamic fields
  useEffect(() => {
    const fetchTickets = async () => {
      if (!dynamicFields?.data || !tableId) {
        setTickets([]);
        return;
      }

      const tickets: ListedTicket[] = [];
      for (const field of dynamicFields.data) {
        try {
          const ticketObj = await suiClient.getDynamicFieldObject({
            parentId: tableId,
            name: field.name, // Use name from dynamic field
          });

          if (ticketObj.data?.content?.dataType === "moveObject") {
            const fields = ticketObj.data.content.fields as any;
            const ticketFields = fields.value.fields; // Access the nested ticket fields
            tickets.push({
              ticketId: (field.name as any).value || field.name, // Use the actual ticket ID from field name
              code: ticketFields.code,
              eventName: ticketFields.event_name,
              seller: ticketFields.seller,
              price: Number(ticketFields.price) / 1_000_000_000,
            });
          }
        } catch (error) {
          console.error("Error fetching ticket:", field.name, error);
        }
      }

      setTickets(tickets);
    };

    fetchTickets();
  }, [dynamicFields, tableId, suiClient]);
 const filteredTickets = tickets.filter((ticket) => {
    // Event name filter
    if (filters.eventName && !ticket.eventName.toLowerCase().includes(filters.eventName.toLowerCase())) return false;

    // Price filters
    if (filters.minPrice && ticket.price < parseFloat(filters.minPrice)) return false;
    if (filters.maxPrice && ticket.price > parseFloat(filters.maxPrice)) return false;

    // Seller filter
    if (filters.seller && !ticket.seller.toLowerCase().includes(filters.seller.toLowerCase())) return false;

    return true;
  });

  // Handle buy ticket
  const handleBuyTicket = async (ticket: ListedTicket) => {
    if (!account) {
      alert("Connect wallet first!");
      return;
    }

    setIsBuying(ticket.ticketId);
    try {
      const amountMist = BigInt(Math.floor(ticket.price * 1_000_000_000));

      const tx = new Transaction();

      const [payment] = tx.splitCoins(tx.gas, [amountMist]);

      tx.moveCall({
        package: PACKAGE_ID,
        module: "contract",
        function: "buy_ticket",
        arguments: [
          tx.pure.id(ticket.ticketId), // ticket_id
          payment,
          tx.object(MARKETPLACE_ID),
        ],
      });

      signAndExecute(
        { transaction: tx },
        {
          onSuccess: () => {
            alert(`Purchased ticket ${ticket.code} for ${ticket.price} SUI`);
            setTickets((prev) =>
              prev.filter((t) => t.ticketId !== ticket.ticketId)
            );
          },
          onError: (err) => {
            console.error(err);
            alert("Failed to purchase ticket");
          },
        }
      );
    } catch (err) {
      console.error(err);
      alert("Error creating transaction");
    } finally {
      setIsBuying(null);
    }
  };

  return (
    <div className="space-y-6">
    <h2 className="text-5xl font-bold text-white clip-text text-transparent mb-7 mt-4">
          Marketpalce
        </h2>
{/* Filters */}
      <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-2xl p-6 border border-gray-700/50 shadow-lg">
        <h4 className="text-xl font-bold text-white mb-4">Filters</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Event Name</label>
            <input
              type="text"
              value={filters.eventName}
              onChange={(e) => setFilters(prev => ({ ...prev, eventName: e.target.value }))}
              placeholder="Search event..."
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Min Price (SUI)</label>
            <input
              type="number"
              value={filters.minPrice}
              onChange={(e) => setFilters(prev => ({ ...prev, minPrice: e.target.value }))}
              placeholder="0"
              min="0"
              step="0.01"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Max Price (SUI)</label>
            <input
              type="number"
              value={filters.maxPrice}
              onChange={(e) => setFilters(prev => ({ ...prev, maxPrice: e.target.value }))}
              placeholder="∞"
              min="0"
              step="0.01"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Seller Address</label>
            <input
              type="text"
              value={filters.seller}
              onChange={(e) => setFilters(prev => ({ ...prev, seller: e.target.value }))}
              placeholder="Search seller..."
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
            />
          </div>
        </div>
        <div className="flex justify-between items-center mt-4">
          <span className="text-gray-400">
            Showing {filteredTickets.length} of {tickets.length} tickets
          </span>
          <button
            onClick={() => setFilters({ eventName: '', minPrice: '', maxPrice: '', seller: '' })}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {tickets.length === 0 ? (
        <div className="text-center py-20 space-y-6">
          <div className="text-8xl opacity-50 animate-pulse">🛒</div>
          <p className="text-2xl text-gray-400">
            No tickets listed for sale.
          </p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="text-center py-20 space-y-6">
          <div className="text-8xl opacity-50 animate-pulse">🔍</div>
          <p className="text-2xl text-gray-400">
            No tickets match your filters.
          </p>
          <button
            onClick={() => setFilters({ eventName: '', minPrice: '', maxPrice: '', seller: '' })}
            className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tickets.map((ticket) => (
            <div
              key={ticket.ticketId}
              className="bg-gray-900 p-4 rounded-xl border border-gray-700"
            >
              <h3 className="text-xl font-bold text-green-300">
                {ticket.eventName}
              </h3>
              <p className="text-sm text-gray-400">Code: {ticket.code}</p>
              <p className="text-sm text-gray-400">
                Seller: {ticket.seller.slice(0, 6)}...{ticket.seller.slice(-4)}
              </p>
              <div className="flex justify-between items-center mt-4">
                <span className="text-2xl font-bold text-green-400">
                  {ticket.price.toFixed(2)} SUI
                </span>
                <button
                  onClick={() => handleBuyTicket(ticket)}
                  disabled={isBuying === ticket.ticketId}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg"
                >
                  {isBuying === ticket.ticketId ? "Buying..." : "Buy Now"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
