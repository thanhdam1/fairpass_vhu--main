// Contract addresses and configuration
export const PACKAGE_ID = "0x8ea9eff3e366a3dc7fcccbf4b9b0c93304b3485f6c0ca38aac40815a120778c8";
export const TREASURY_ID = "0xdc65a6e1b839be810d23f2c0318a983aa8c7ffd3284fad998eab6a2f186200a7";
// Marketplace type for dynamic querying
export const MARKETPLACE_TYPE = `${PACKAGE_ID}::contract::Marketplace`;

// Marketplace object ID from contract deployment
export const MARKETPLACE_ID = "0x702710e3d810defbc398325697605ac137a18ec7c865c4099fd403ece7786345";

// Treasury type for querying
export const TREASURY_TYPE = `${PACKAGE_ID}::contract::Treasury`;

// Event Registry type for querying
export const EVENT_REGISTRY_TYPE = `${PACKAGE_ID}::contract::EventRegistry`;

// Event type for querying
export const EVENT_TYPE = `${PACKAGE_ID}::contract::Event`;

// Function to find the correct Marketplace object
export const findMarketplaceId = async (suiClient: any) => {
  try {
    // Marketplace is a shared object, so query with empty owner
    const objects = await suiClient.getOwnedObjects({
      owner: "",
      filter: {
        StructType: `${PACKAGE_ID}::contract::Marketplace`,
      },
      options: { showContent: true },
    });
    if (objects.data.length > 0) return objects.data[0].objectId;
    return null;
  } catch (error) {
    console.error("Error finding Marketplace:", error);
    return null;
  }
};

// Event Registry object ID (shared object - to be determined)
export const EVENT_REGISTRY_ID = "0x8ea9eff3e366a3dc7fcccbf4b9b0c93304b3485f6c0ca38aac40815a120778c8"; // Placeholder - will be updated with correct ID

// Function to find the actual Event Registry ID
export async function findActualEventRegistryId(suiClient: any) {
  try {
    // Method 1: Try getOwnedObjects with empty owner (same as marketplace)
    const objects = await suiClient.getOwnedObjects({
      owner: "",
      filter: {
        StructType: `${PACKAGE_ID}::contract::EventRegistry`,
      },
      options: { showContent: true },
    });

    if (objects.data && objects.data.length > 0) {
      console.log("Found EventRegistry via getOwnedObjects:", objects.data[0].objectId);
      return objects.data[0].objectId;
    }

    // Method 2: Try queryObjects with StructType filter
    const queryObjects = await suiClient.queryObjects({
      filter: {
        StructType: `${PACKAGE_ID}::contract::EventRegistry`,
      },
      options: { showContent: true },
      limit: 10,
    });

    if (queryObjects.data && queryObjects.data.length > 0) {
      console.log("Found EventRegistry via queryObjects:", queryObjects.data[0].data?.objectId);
      return queryObjects.data[0].data?.objectId;
    }

    // Method 3: Try to get objects owned by the deployer (in case it's not shared correctly)
    const deployerObjects = await suiClient.getOwnedObjects({
      owner: "0x8ea9eff3e366a3dc7fcccbf4b9b0c93304b3485f6c0ca38aac40815a120778c8", // deployer address from package
      filter: {
        StructType: `${PACKAGE_ID}::contract::EventRegistry`,
      },
      options: { showContent: true },
    });

    if (deployerObjects.data && deployerObjects.data.length > 0) {
      console.log("Found EventRegistry owned by deployer:", deployerObjects.data[0].objectId);
      return deployerObjects.data[0].objectId;
    }

    console.log("EventRegistry not found, using fallback");
    return EVENT_REGISTRY_ID; // fallback
  } catch (error) {
    console.error("Error finding Event Registry:", error);
    return EVENT_REGISTRY_ID; // fallback
  }
}

// Function to fetch all events from the registry
export async function fetchEventsFromRegistry(suiClient: any) {
  try {
    // First find the actual registry ID
    const actualRegistryId = await findActualEventRegistryId(suiClient);

    // Get the registry object
    const registry = await suiClient.getObject({
      id: actualRegistryId,
      options: { showContent: true },
    });

    if (registry.data?.content?.dataType !== "moveObject") {
      return [];
    }

    const registryFields = registry.data.content.fields as any;
    const eventIds = registryFields.event_ids || [];

    // Fetch each event object
    const events = [];
    for (const eventId of eventIds) {
      try {
        const eventObj = await suiClient.getObject({
          id: eventId,
          options: { showContent: true },
        });

        if (eventObj.data?.content?.dataType === "moveObject") {
          const eventFields = eventObj.data.content.fields as any;
          events.push({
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

    return events;
  } catch (error) {
    console.error("Error fetching events from registry:", error);
    return [];
  }
}



// Contract constants
export const TICKET_PRICE = 100_000_000; // 0.1 SUI in MIST
export const TICKET_PRICE_SUI = 0.01;

// Ticket status
export const TICKET_STATUS = {
  OWNED: "owned",
  LISTED: "listed",
  AVAILABLE: "available"
};
