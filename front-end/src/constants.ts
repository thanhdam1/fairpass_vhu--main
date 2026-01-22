// Contract addresses and configuration
export const PACKAGE_ID = "0x050fbc9e234c648b565d516757d25d90b58c5cce6ef61144850bea67bbea9655";
export const TREASURY_ID = "0xd3d2a7d1e4cbb2a2d6421acc847c9bf5a3db09157cf662631a5b986f0be15a4d";
// Marketplace type for dynamic querying
export const MARKETPLACE_TYPE = `${PACKAGE_ID}::contract::Marketplace`;

// Marketplace object ID from contract deployment
export const MARKETPLACE_ID = "0x950f2617e0e9df51c213c341ddee6348e6a999ab6482b9198b9d472aa82ca110";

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

// Function to find the correct Treasury object
export const findTreasuryId = async (suiClient: any) => {
  try {
    // Try method 1: Query with null owner (64 zeros) for shared objects
    const objects = await suiClient.getOwnedObjects({
      owner: "0x0000000000000000000000000000000000000000000000000000000000000000",
      filter: {
        StructType: `${PACKAGE_ID}::contract::Treasury`,
      },
      options: { showContent: true },
    });

    if (objects.data && objects.data.length > 0) {
      console.log("Found Treasury via getOwnedObjects:", objects.data[0].objectId);
      return objects.data[0].objectId;
    }

    // Try method 2: Use the hardcoded Treasury ID as fallback
    try {
      const treasuryObj = await suiClient.getObject({
        id: TREASURY_ID,
        options: { showContent: true },
      });

      if (treasuryObj.data) {
        console.log("Found Treasury via hardcoded ID:", TREASURY_ID);
        return TREASURY_ID;
      }
    } catch (error) {
      console.log("Hardcoded Treasury ID not found, continuing search...");
    }

    console.log("Treasury not found");
    return null;
  } catch (error) {
    console.error("Error finding Treasury:", error);
    return null;
  }
};

// Function to find the correct Random object
export const findRandomId = async (suiClient: any) => {
  try {
    // Try common Random object IDs
    const possibleIds = ["0x8", "0x9", "0x6", "0x7"];

    for (const id of possibleIds) {
      try {
        const randomObj = await suiClient.getObject({
          id,
          options: { showContent: true },
        });

        if (randomObj.data) {
          console.log("Found Random object at:", id);
          return id;
        }
      } catch (error) {
        // Continue to next ID
      }
    }

    // Try querying for Random objects
    try {
      const objects = await suiClient.getOwnedObjects({
        owner: "0x0000000000000000000000000000000000000000000000000000000000000000",
        filter: {
          StructType: `0x2::random::Random`,
        },
        options: { showContent: true },
      });

      if (objects.data && objects.data.length > 0) {
        console.log("Found Random via query:", objects.data[0].objectId);
        return objects.data[0].objectId;
      }
    } catch (error) {
      console.log("Could not query for Random objects");
    }

    console.log("Random object not found, using 0x8 as fallback");
    return "0x8"; // fallback
  } catch (error) {
    console.error("Error finding Random:", error);
    return "0x8"; // fallback
  }
};

// Event Registry object ID (shared object)
export const EVENT_REGISTRY_ID = "0x74cdb2c18c89014ef2692b672556a0c8ec26ceb2464ce95e2787b3e80562d102";

// Function to find the actual Event Registry ID
export async function findActualEventRegistryId(suiClient: any) {
  try {
    // Method 1: Try getOwnedObjects with empty owner (same as marketplace)
    const objects = await suiClient.getOwnedObjects({
      owner: "0x0000000000000000000000000000000000000000000000000000000000000000",
      filter: {
        StructType: `${PACKAGE_ID}::contract::EventRegistry`,
      },
      options: { showContent: true },
    });

    if (objects.data && objects.data.length > 0) {
      console.log("Found EventRegistry via getOwnedObjects:", objects.data[0].objectId);
      return objects.data[0].objectId;
    }



    // Method 3: Try to get objects owned by the deployer (in case it's not shared correctly)
    
    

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
        const eventObj = await suiClient.multiGetObjects({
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
