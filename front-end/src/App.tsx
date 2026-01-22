import { useState, useEffect } from "react";
import {
  useCurrentAccount,
  useSuiClientQuery,
  useSignAndExecuteTransaction,
  useSuiClient,
  ConnectButton,
} from "@mysten/dapp-kit";
import { Transaction } from "@mysten/sui/transactions";
import TicketCard from "./components/TicketCard";
import ImportTicketButton from "./components/ImportTicketButton";
import Marketplace from "./components/Marketplace";
import InfoModal from "./components/InfoModal";
import CreateEventButton from "./components/CreateEventButton";
import EventCard from "./components/EventCard";
import { PACKAGE_ID, fetchEventsFromRegistry } from "./constants";

interface TicketObject {
  objectId: string;
  code: string;
  eventName: string;
  owner: string;
  isListed: boolean;
  seller?: string;
  price?: string;
}

type TabType =
  | "home"
  | "import"
  | "wallet"
  | "marketplace"
  | "events"
  | "show"
  | "manage"
  | "history";

function App() {
  const account = useCurrentAccount();
  const [tickets, setTickets] = useState<TicketObject[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [isOpen, setIsOpen] = useState(false);

  // Query owned objects
  const { data: ownedObjects, refetch } = useSuiClientQuery(
    "getOwnedObjects",
    {
      owner: account?.address || "",
      filter: {
        StructType: `${PACKAGE_ID}::contract::Ticketbox`,
      },
      options: {
        showContent: true,
        showType: true,
      },
    },
    {
      enabled: !!account,
    }
  );

  useEffect(() => {
    if (ownedObjects?.data) {
      const ticketList: TicketObject[] = [];

      ownedObjects.data.forEach((obj) => {
        const content = obj.data?.content;
        if (content && content.dataType === "moveObject") {
          const fields = content.fields as any;

          if (obj.data?.type?.includes("::Ticketbox")) {
            ticketList.push({
              objectId: obj.data.objectId,
              code: fields.code || "",
              eventName: fields.event_name || "",
              owner: fields.owner || account?.address || "",
              isListed: fields.is_listed || false,
            });
          }
        }
      });

      setTickets(ticketList);
    }
  }, [ownedObjects, refreshKey, account]);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
    refetch();
  };

  if (!account) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center space-y-8">
            <div>
              <div className="text-6xl mb-4">🎫</div>
              <h1 className="text-heading-1 text-center">FAIRPASS</h1>
              <p className="text-body text-center">
                Transform your event tickets into blockchain NFTs. Import,
                trade, and manage your tickets securely on the Sui network.
              </p>
            </div>

            <div className="flex justify-center">
              <ConnectButton className="btn btn-primary btn-lg" />
            </div>

            {/* Feature highlights */}
            <div className="space-y-3 pt-8">
              <div className="flex items-center justify-center gap-3 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Secure NFT Tickets</span>
              </div>
              <div className="flex items-center justify-center gap-3 text-sm">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Decentralized Marketplace</span>
              </div>
              <div className="flex items-center justify-center gap-3 text-sm">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Event Management Tools</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navigationTabs = [
    { key: "home" as TabType, label: "Home", emoji: "" },
    { key: "events" as TabType, label: "Events", emoji: "" },
    { key: "show" as TabType, label: "Show Events", emoji: "" },
    { key: "wallet" as TabType, label: "My Tickets", emoji: "" },
    { key: "marketplace" as TabType, label: "Marketplace", emoji: "" },
    { key: "import" as TabType, label: "Import", emoji: "" },
    { key: "manage" as TabType, label: "Manage Events", emoji: "" },
    { key: "history" as TabType, label: "History", emoji: "" },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case "home":
        return <HomeTab onCreateEvent={() => setActiveTab("events")} />;
      case "import":
        return (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent mb-4">
                Import Ticket
              </h2>
              <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
                Enter your ticket code from your email to mint it as an NFT on
                the blockchain
              </p>
            </div>
            <div className="flex justify-center">
              <div className="w-full max-w-lg">
                <ImportTicketButton onSuccess={handleRefresh} />
              </div>
            </div>
          </div>
        );
      case "wallet":
        return (
          <div className="space-y-8">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-5xl font-bold text-white clip-text text-transparent mb-4 mt-4">
                  My Tickets
                </h2>
                <p className="text-xl text-gray-400">
                  Manage your ticket collection
                </p>
              </div>
              <button
                onClick={handleRefresh}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all duration-300 flex items-center space-x-3 shadow-lg hover:shadow-xl"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <span>Refresh</span>
              </button>
            </div>

            {tickets.length === 0 ? (
              <div className="text-center py-20 space-y-6">
                <p className="text-2xl text-gray-400">
                  No tickets yet. Start by importing your first ticket!
                </p>
                <button
                  onClick={() => setActiveTab("import")}
                  className="px-8 py-4 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                  Import Ticket
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {tickets.map((ticket) => (
                    <TicketCard
                      key={ticket.objectId}
                      ticketId={ticket.objectId}
                      code={ticket.code}
                      eventName={ticket.eventName}
                      owner={ticket.owner}
                      isListed={ticket.isListed}
                      onPurchase={handleRefresh}
                    />
                  ))}
                </div>

                {/* Enhanced Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-12">
                  <div className="stats-card">
                    <div className="text-4xl font-bold gradient-text mb-2">
                      {tickets.length}
                    </div>
                    <div className="text-gray-400 text-lg">Total Tickets</div>
                  </div>
                  <div className="stats-card">
                    <div className="text-4xl font-bold gradient-text mb-2">
                      {
                        tickets.filter(
                          (t) => t.owner === account!.address && !t.isListed
                        ).length
                      }
                    </div>
                    <div className="text-gray-400 text-lg">
                      Owned & Available
                    </div>
                  </div>
                  <div className="stats-card">
                    <div className="text-4xl font-bold gradient-text mb-2">
                      {
                        tickets.filter(
                          (t) => t.owner === account!.address && t.isListed
                        ).length
                      }
                    </div>
                    <div className="text-gray-400 text-lg">Listed for Sale</div>
                  </div>
                  <div className="stats-card">
                    <div className="text-4xl font-bold gradient-text mb-2">
                      {
                        tickets.filter((t) => t.owner !== account!.address)
                          .length
                      }
                    </div>
                    <div className="text-gray-400 text-lg">From Others</div>
                  </div>
                </div>
              </>
            )}
          </div>
        );
      case "events":
        return <EventsTab onEventChange={handleRefresh} />;
      case "show":
        return <ShowTab />;
      case "marketplace":
        return <Marketplace />;
      case "manage":
        return <ManageTab onEventChange={handleRefresh} />;
      case "history":
        return <HistoryTab />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen">
      {/* Clean Header */}
      <header className="header">
        <div className="container">
          <div className="header-content">
            <div className="flex items-center gap-3">
              <div className="text-3xl"></div>
              <h1 className="text-2xl font-bold gradient-text">FAIRPASS</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-caption hidden md:block">
                {account?.address?.slice(0, 6)}...{account?.address?.slice(-4)}
              </div>
              <ConnectButton className="btn btn-secondary btn-sm" />
            </div>
          </div>
        </div>
      </header>

      {/* Clean Navigation */}
      <nav className="nav">
        <div className="container">
          <div className="nav-tabs">
            {navigationTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`nav-tab ${activeTab === tab.key ? "active" : ""}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container py-8">
        <div className="fade-in">{renderTabContent()}</div>
      </main>

      {/* Footer */}
      <footer className="footer mt-16">
        <div className="container">
          <div className="py-8 border-t border-border">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="text-2xl"></div>
                  <span className="text-lg font-bold gradient-text">
                    FAIRPASS
                  </span>
                </div>
                <p className="text-caption">
                  Transform your event tickets into blockchain NFTs. Secure,
                  decentralized, and fully owned by you.
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-primary mb-4">Quick Links</h4>
                <div className="space-y-2">
                  <button
                    onClick={() => setActiveTab("home")}
                    className="block text-caption hover:text-primary transition-colors"
                  >
                    Home
                  </button>
                  <button
                    onClick={() => setActiveTab("events")}
                    className="block text-caption hover:text-primary transition-colors"
                  >
                    Events
                  </button>
                  <button
                    onClick={() => setActiveTab("marketplace")}
                    className="block text-caption hover:text-primary transition-colors"
                  >
                    Marketplace
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-primary mb-4">Support</h4>
                <div className="space-y-2">
                  <button
                    onClick={() => setIsOpen(true)}
                    className="block text-caption hover:text-primary transition-colors"
                  >
                    About FAIRPASS
                  </button>
                  <div className="text-caption">Network: Sui Testnet</div>
                  <div className="text-caption">Built on Sui Blockchain</div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-border text-center">
              <p className="text-caption">
                © 2025 FAIRPASS. Built with on Sui blockchain.
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Info Modal */}
      <InfoModal isOpen={isOpen} setIsOpen={setIsOpen} />
    </div>
  );
}

// HomeTab Component
function HomeTab({ onCreateEvent }: { onCreateEvent: () => void }) {
  const account = useCurrentAccount();

  return (
    <div className="min-h-screen flex items-center justify-center py-20">
      <div className="max-w-4xl mx-auto text-center px-4">
        <div className="mb-8">
          <span className="inline-block px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-semibold rounded-full mb-6">
            Built on Sui Blockchain
          </span>
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
          <span className="block text-gray-900 dark:text-white">The Future of</span>
          <span className="hero-text-gradient block mt-2 pb-2">Event Ticketing</span>
        </h1>

        <p className="max-w-2xl mx-auto text-lg md:text-xl text-gray-600 dark:text-muted-dark mb-12 leading-relaxed">
          Secure, transparent, and fair ticket distribution. No more scalpers, no more fakes. Just authentic experiences powered by blockchain.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button
            onClick={onCreateEvent}
            className="btn btn-primary btn-lg px-8 py-4 text-lg font-semibold shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
          >
            <svg className="w-6 h-6 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Create Event
          </button>

          <button
            onClick={() => window.location.hash = "#marketplace"}
            className="btn btn-secondary btn-lg px-8 py-4 text-lg font-semibold shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300"
          >
            <svg className="w-6 h-6 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            Explore Marketplace
          </button>
        </div>

        {/* Feature highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Secure NFTs</h3>
            <p className="text-gray-400">Every ticket is a unique NFT secured on blockchain</p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Scalpers</h3>
            <p className="text-gray-400">Fair distribution prevents ticket scalping</p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Instant Transfer</h3>
            <p className="text-gray-400">Transfer tickets instantly with blockchain speed</p>
          </div>
        </div>

        {!account && (
          <div className="mt-12 p-6 bg-gradient-to-r from-blue-900/20 to-purple-900/20 rounded-2xl border border-blue-500/20">
            <p className="text-gray-300 mb-4">Ready to get started?</p>
            <ConnectButton className="btn btn-primary" />
          </div>
        )}
      </div>
    </div>
  );
}

// EventsTab Component
function EventsTab({ onEventChange }: { onEventChange: () => void }) {
  const [_onEventChange] = useState(onEventChange);
  const [_account] = useState(useCurrentAccount());
  const suiClient = useSuiClient();
  const [events, setEvents] = useState<any[]>([]);
  const [_isLoading, setIsLoading] = useState(true);


  // Fetch events from the registry
  useEffect(() => {
    const fetchEvents = async () => {
      setIsLoading(true);
      try {
        const foundEvents = await fetchEventsFromRegistry(suiClient);
        setEvents(foundEvents);
      } catch (error) {
        console.error("Error fetching events:", error);
        setEvents([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
  }, [suiClient]);

  const handleEventRefresh = () => {
    // Refetch by calling the effect again
    setEvents([]);
    setIsLoading(true);
    // The useEffect will run again and refetch
    window.location.reload(); // Simple refresh for now
  };

  return (
    <div className="space-y-12">
      <div className="text-center">
        <h2 className="text-5xl font-bold text-white clip-text text-transparent mb-4 mt-4">
          Created Event
        </h2>
        <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
          Create events and buy tickets for upcoming events
        </p>
      </div>

      {/* Create Event Section */}
      <div className="flex justify-center">
        <div className="w-full max-w-3xl">
          <CreateEventButton onSuccess={handleEventRefresh} />
        </div>
      </div>

      {/* Events List */}
      <div>
        {events.length === 0 ? (
          <div className="text-center py-20 space-y-6">
            <div className="text-8xl opacity-50 animate-pulse">🎪</div>
            <p className="text-2xl text-gray-400">
              No events created yet. Be the first to create an event!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <EventCard
                key={event.objectId}
                eventId={event.objectId}
                name={event.name}
                description={event.description}
                venue={event.venue}
                date={event.date}
                ticketPrice={event.ticketPrice}
                maxTickets={event.maxTickets}
                ticketsSold={event.ticketsSold}
                organizer={event.organizer}
                isActive={event.isActive}
                onPurchase={handleEventRefresh}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ManageTab Component
function ManageTab({ onEventChange }: { onEventChange: () => void }) {
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const [isDeactivating, setIsDeactivating] = useState<string | null>(null);
  const [userEvents, setUserEvents] = useState<any[]>([]);
  const [_eventsLoading, setEventsLoading] = useState(true);

  // Fetch all events and filter by organizer
  useEffect(() => {
    const fetchUserEvents = async () => {
      if (!account?.address) {
        setUserEvents([]);
        setEventsLoading(false);
        return;
      }

      try {
        const allEvents = await fetchEventsFromRegistry(suiClient);
        const filteredEvents = allEvents.filter(
          (event: any) => event.organizer === account.address
        );
        setUserEvents(filteredEvents);
      } catch (error) {
        console.error("Error fetching user events:", error);
        setUserEvents([]);
      } finally {
        setEventsLoading(false);
      }
    };

    fetchUserEvents();
  }, [account, suiClient]);

  const { data: transactionRecords } = useSuiClientQuery("getOwnedObjects", {
    owner: "",
    filter: { StructType: `${PACKAGE_ID}::contract::TransactionRecord` },
    options: { showContent: true, showType: true },
  });

  const events = userEvents || [];

  const transactions =
    transactionRecords?.data
      ?.map((obj) => {
        const content = obj.data?.content;
        if (content?.dataType === "moveObject") {
          const fields = content.fields as any;
          return {
            eventId: fields.event_id || "",
            amount: Number(fields.amount) || 0,
            transactionType: fields.transaction_type || "",
          };
        }
        return null;
      })
      .filter((tx): tx is NonNullable<typeof tx> => tx !== null) || [];

  const getEventRevenue = (eventId: string) => {
    return transactions
      .filter(
        (tx) => tx.eventId === eventId && tx.transactionType === "purchase"
      )
      .reduce((total, tx) => total + tx.amount, 0);
  };

  const totalRevenue = events.reduce(
    (total, event) => total + getEventRevenue(event.objectId),
    0
  );
  const totalTicketsSold = events.reduce(
    (total, event) => total + event.ticketsSold,
    0
  );

  const handleDeactivateEvent = async (eventId: string) => {
    if (!account) return;
    setIsDeactivating(eventId);
    try {
      const tx = new Transaction();
      tx.moveCall({
        package: PACKAGE_ID,
        module: "contract",
        function: "deactivate_event",
        arguments: [tx.object(eventId)],
      });

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log("Event deactivated successfully", result);
            alert("Event deactivated successfully!");
            onEventChange();
          },
          onError: (error: any) => {
            console.error("Error deactivating event:", error);
            alert("Failed to deactivate event. Please try again.");
          },
        }
      );
    } catch (error) {
      console.error("Error deactivating event:", error);
      alert("Failed to deactivate event. Please try again.");
    } finally {
      setIsDeactivating(null);
    }
  };

  return (
    <div className="space-y-12">
      <div className="text-center">
        <h2 className="text-5xl font-bold text-white clip-text text-transparent mb-4 mt-4">
          Manage My Events
        </h2>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Manage your created events, view statistics and revenue
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="bg-gradient-to-br from-blue-900/40 to-purple-900/40 rounded-2xl p-8 text-center border border-blue-500/30 shadow-lg">
          <div className="text-4xl font-bold text-blue-400 mb-3">
            {events.length}
          </div>
          <div className="text-gray-400 text-lg">My Events</div>
        </div>
        <div className="bg-gradient-to-br from-green-900/40 to-blue-900/40 rounded-2xl p-8 text-center border border-green-500/30 shadow-lg">
          <div className="text-4xl font-bold text-green-400 mb-3">
            {totalTicketsSold}
          </div>
          <div className="text-gray-400 text-lg">Total Tickets Sold</div>
        </div>
        <div className="bg-gradient-to-br from-purple-900/40 to-pink-900/40 rounded-2xl p-8 text-center border border-purple-500/30 shadow-lg">
          <div className="text-4xl font-bold text-purple-400 mb-3">
            {(totalRevenue / 1_000_000_000).toFixed(2)} SUI
          </div>
          <div className="text-gray-400 text-lg">Total Revenue</div>
        </div>
        <div className="bg-gradient-to-br from-orange-900/40 to-yellow-900/40 rounded-2xl p-8 text-center border border-orange-500/30 shadow-lg">
          <div className="text-4xl font-bold text-orange-400 mb-3">
            {events.filter((e) => e.isActive).length}
          </div>
          <div className="text-gray-400 text-lg">Active Events</div>
        </div>
      </div>

      {/* Events Management */}
      <div>
        <h3 className="text-3xl font-bold text-white mb-8">My Events</h3>

        {events.length === 0 ? (
          <div className="text-center py-20 space-y-6">
            <div className="text-8xl opacity-50 animate-pulse">🎪</div>
            <p className="text-2xl text-gray-400">
              You haven't created any events yet.
            </p>
            <p className="text-gray-500">
              Go to the Events tab to create your first event!
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {events.map((event) => {
              const revenue = getEventRevenue(event.objectId);
              const availableTickets = event.maxTickets - event.ticketsSold;
              const eventDate = new Date(event.date * 1000);
              const isPastEvent = eventDate < new Date();

              return (
                <div
                  key={event.objectId}
                  className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-2xl p-8 border border-gray-700/50 shadow-lg"
                >
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h4 className="text-2xl font-bold text-white mb-2">
                        {event.name}
                      </h4>
                      <p className="text-gray-400 text-lg">
                        {event.description}
                      </p>
                      <p className="text-gray-400 text-lg">{event.venue}</p>
                      <p className="text-gray-400 text-lg">
                        {eventDate.toLocaleDateString()} at{" "}
                        {eventDate.toLocaleTimeString()}
                      </p>
                    </div>
                    <div className="flex flex-col items-end space-y-3">
                      <span
                        className={`px-4 py-2 rounded-full text-sm font-semibold ${
                          event.isActive
                            ? "bg-green-600 text-white"
                            : "bg-red-600 text-white"
                        }`}
                      >
                        {event.isActive ? "Active" : "Inactive"}
                      </span>
                      {isPastEvent && (
                        <span className="px-4 py-2 rounded-full text-sm font-semibold bg-gray-600 text-white">
                          Past Event
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Event Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-400 mb-1">
                        {event.ticketsSold}
                      </div>
                      <div className="text-gray-400 text-sm">Sold</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-400 mb-1">
                        {availableTickets}
                      </div>
                      <div className="text-gray-400 text-sm">Available</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-400 mb-1">
                        {(event.ticketPrice / 1_000_000_000).toFixed(2)} SUI
                      </div>
                      <div className="text-gray-400 text-sm">Price</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-400 mb-1">
                        {(revenue / 1_000_000_000).toFixed(2)} SUI
                      </div>
                      <div className="text-gray-400 text-sm">Revenue</div>
                    </div>
                  </div>

                  {/* Management Actions */}
                  <div className="flex justify-end">
                    {event.isActive && !isPastEvent && (
                      <button
                        onClick={() => handleDeactivateEvent(event.objectId)}
                        disabled={isDeactivating === event.objectId}
                        className="px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white text-lg font-semibold rounded-xl transition-all duration-300 flex items-center space-x-3 shadow-lg hover:shadow-xl"
                      >
                        {isDeactivating === event.objectId ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Deactivating...</span>
                          </>
                        ) : (
                          <span>Deactivate Event</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ShowTab Component - Displays all created events using EventCreated events
function ShowTab() {
  const suiClient = useSuiClient();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: "all", // 'all', 'active', 'inactive'
    date: "all", // 'all', 'upcoming', 'past'
    venue: "",
    minPrice: "",
    maxPrice: "",
  });
  useEffect(() => {
    const fetchAllEvents = async () => {
      try {
        // Query EventCreated events to get all event IDs
        const eventCreatedEvents = await suiClient.queryEvents({
          query: {
            MoveEventType: `${PACKAGE_ID}::contract::EventCreated`,
          },
          order: "descending",
        });

        // Extract unique event IDs from events
        const eventIds = new Set<string>();
        for (const event of eventCreatedEvents.data) {
          if (event.parsedJson && (event.parsedJson as any).event_id) {
            const eventId = (event.parsedJson as any).event_id as string;
            eventIds.add(eventId);
          }
        }

        // Fetch each event object
        const fetchedEvents = [];
        for (const eventId of eventIds) {
          try {
            const eventObj = await suiClient.getObject({
              id: eventId,
              options: { showContent: true },
            });

            if (eventObj.data?.content?.dataType === "moveObject") {
              const eventFields = eventObj.data.content.fields as any;
              fetchedEvents.push({
                objectId: eventObj.data.objectId || "",
                name: eventFields.name || "",
                description: eventFields.description || "",
                venue: eventFields.venue || "",
                date: Number(eventFields.date) || 0,
                ticketPrice: Number(eventFields.ticket_price) || 0,
                maxTickets: Number(eventFields.max_tickets) || 0,
                ticketsSold: Number(eventFields.tickets_sold) || 0,
                organizer: eventFields.organizer || "",
                isActive: eventFields.is_active || false,
              });
            }
          } catch (error) {
            console.error(`Error fetching event ${eventId}:`, error);
          }
        }

        setEvents(fetchedEvents);
      } catch (error) {
        console.error("Error fetching events:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllEvents();
  }, [suiClient]);

  const handleRefresh = () => {
    setIsLoading(true);
    setEvents([]);
    // Trigger re-fetch
    const fetchAgain = async () => {
      try {
        const eventCreatedEvents = await suiClient.queryEvents({
          query: {
            MoveEventType: `${PACKAGE_ID}::contract::EventCreated`,
          },
          order: "descending",
        });

        const eventIds = new Set<string>();
        for (const event of eventCreatedEvents.data) {
          if (event.parsedJson && (event.parsedJson as any).event_id) {
            const eventId = (event.parsedJson as any).event_id as string;
            eventIds.add(eventId);
          }
        }

        const fetchedEvents = [];
        for (const eventId of eventIds) {
          try {
            const eventObj = await suiClient.getObject({
              id: eventId,
              options: { showContent: true },
            });

            if (eventObj.data?.content?.dataType === "moveObject") {
              const eventFields = eventObj.data.content.fields as any;
              fetchedEvents.push({
                objectId: eventObj.data.objectId || "",
                name: eventFields.name || "",
                description: eventFields.description || "",
                venue: eventFields.venue || "",
                date: Number(eventFields.date) || 0,
                ticketPrice: Number(eventFields.ticket_price) || 0,
                maxTickets: Number(eventFields.max_tickets) || 0,
                ticketsSold: Number(eventFields.tickets_sold) || 0,
                organizer: eventFields.organizer || "",
                isActive: eventFields.is_active || false,
              });
            }
          } catch (error) {
            console.error(`Error fetching event ${eventId}:`, error);
          }
        }

        setEvents(fetchedEvents);
      } catch (error) {
        console.error("Error refreshing events:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAgain();
  };
  // Filter events based on filters
  const filteredEvents = events.filter((event) => {
    const eventDate = new Date(event.date * 1000);
    const isPast = eventDate < new Date();
    const priceInSui = event.ticketPrice / 1_000_000_000;

    // Status filter
    if (filters.status === "active" && !event.isActive) return false;
    if (filters.status === "inactive" && event.isActive) return false;

    // Date filter
    if (filters.date === "upcoming" && isPast) return false;
    if (filters.date === "past" && !isPast) return false;

    // Venue filter
    if (
      filters.venue &&
      !event.venue.toLowerCase().includes(filters.venue.toLowerCase())
    )
      return false;

    // Price filters
    if (filters.minPrice && priceInSui < parseFloat(filters.minPrice))
      return false;
    if (filters.maxPrice && priceInSui > parseFloat(filters.maxPrice))
      return false;

    return true;
  });
  return (
    <div className="space-y-12">
      <div className="text-center">
        <h2 className="text-5xl font-bold text-white clip-text text-transparent mb-4 mt-4">
          Show Events
        </h2>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Browse all events that have been created by all users
        </p>
      </div>

      {/* Events List */}
      <div>
        {/* Filters */}
        <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-2xl p-6 border border-gray-700/50 shadow-lg mb-8">
          <h4 className="text-xl font-bold text-white mb-4">Filters</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, status: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Date
              </label>
              <select
                value={filters.date}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Venue
              </label>
              <input
                type="text"
                value={filters.venue}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, venue: e.target.value }))
                }
                placeholder="Search venue..."
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Min Price (SUI)
              </label>
              <input
                type="number"
                value={filters.minPrice}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
                }
                placeholder="0"
                min="0"
                step="0.01"
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Max Price (SUI)
              </label>
              <input
                type="number"
                value={filters.maxPrice}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
                }
                placeholder="∞"
                min="0"
                step="0.01"
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
          <div className="flex justify-between items-center mt-4">
            <span className="text-gray-400">
              Showing {filteredEvents.length} of {events.length} events
            </span>
            <button
              onClick={() =>
                setFilters({
                  status: "all",
                  date: "all",
                  venue: "",
                  minPrice: "",
                  maxPrice: "",
                })
              }
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
        <div className="flex justify-between items-center mb-8">
          <h3 className="text-3xl font-bold text-white">
            All Created Events ({events.length})
          </h3>
          <button
            onClick={handleRefresh}
            className="px-6 py-3 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-xl transition-all duration-300 flex items-center space-x-3 shadow-lg hover:shadow-xl"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>Refresh</span>
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-20 space-y-6">
            <div className="text-8xl opacity-50 animate-pulse"></div>
            <p className="text-2xl text-gray-400">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20 space-y-6">
            <div className="text-8xl opacity-50 animate-pulse"></div>
            <p className="text-2xl text-gray-400">
              No events have been created yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <EventCard
                key={event.objectId}
                eventId={event.objectId}
                name={event.name}
                description={event.description}
                venue={event.venue}
                date={event.date}
                ticketPrice={event.ticketPrice}
                maxTickets={event.maxTickets}
                ticketsSold={event.ticketsSold}
                organizer={event.organizer}
                isActive={event.isActive}
                onPurchase={handleRefresh}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// HistoryTab Component
function HistoryTab() {
  const account = useCurrentAccount();

  const { data: transactionRecords } = useSuiClientQuery(
    "getOwnedObjects",
    {
      owner: account?.address || "",
      filter: { StructType: `${PACKAGE_ID}::contract::TransactionRecord` },
      options: { showContent: true, showType: true },
    },
    { enabled: !!account }
  );

  const transactions =
    transactionRecords?.data
      ?.map((obj) => {
        const content = obj.data?.content;
        if (content?.dataType === "moveObject") {
          const fields = content.fields as any;
          return {
            objectId: obj.data?.objectId || "",
            transactionType: fields.transaction_type || "",
            ticketId: fields.ticket_id || "",
            eventId: fields.event_id || "",
            fromAddress: fields.from_address || "",
            toAddress: fields.to_address || "",
            amount: Number(fields.amount) || 0,
            timestamp: Number(fields.timestamp) || 0,
          };
        }
        return null;
      })
      .filter((tx): tx is NonNullable<typeof tx> => tx !== null) || [];

  const sortedTransactions = transactions.sort((a, b) =>
    b.objectId.localeCompare(a.objectId)
  );

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "import":
        return "📥";
      case "purchase":
        return "🎫";
      case "buy":
        return "🛒";
      default:
        return "📋";
    }
  };

  const getTransactionLabel = (type: string) => {
    switch (type) {
      case "import":
        return "Imported Ticket";
      case "purchase":
        return "Purchased Event Ticket";
      case "buy":
        return "Bought from Marketplace";
      default:
        return "Transaction";
    }
  };

  return (
    <div className="space-y-12">
      <div className="text-center">
        <h2 className="text-5xl font-bold text-white clip-text text-transparent mb-4 mt-4">
          Transaction History
        </h2>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Your complete ticket transaction history
        </p>
      </div>

      {sortedTransactions.length === 0 ? (
        <div className="text-center py-20 space-y-6">
          <div className="text-8xl opacity-50 animate-pulse">📋</div>
          <p className="text-2xl text-gray-400">
            No transactions yet. Start by importing or buying tickets!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {sortedTransactions.map((tx) => (
            <div
              key={tx.objectId}
              className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 rounded-2xl p-8 border border-gray-700/50 shadow-lg"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-6">
                  <div className="text-5xl">
                    {getTransactionIcon(tx.transactionType)}
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold text-white">
                      {getTransactionLabel(tx.transactionType)}
                    </h3>
                    <div className="text-lg text-gray-400 space-y-2">
                      <p>
                        Ticket ID: {tx.ticketId.slice(0, 8)}...
                        {tx.ticketId.slice(-6)}
                      </p>
                      {tx.eventId !==
                        "0x0000000000000000000000000000000000000000000000000000000000000000" && (
                        <p>
                          Event ID: {tx.eventId.slice(0, 8)}...
                          {tx.eventId.slice(-6)}
                        </p>
                      )}
                      <p>
                        Amount: {(tx.amount / 1_000_000_000).toFixed(2)} SUI
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <p>
                    From: {tx.fromAddress.slice(0, 6)}...
                    {tx.fromAddress.slice(-4)}
                  </p>
                  <p>
                    To: {tx.toAddress.slice(0, 6)}...{tx.toAddress.slice(-4)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
