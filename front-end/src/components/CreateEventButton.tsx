import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
} from "@mysten/dapp-kit";
import { PACKAGE_ID, findActualEventRegistryId } from "../constants";

interface CreateEventButtonProps {
  onSuccess: () => void;
}

function CreateEventButton({ onSuccess }: CreateEventButtonProps) {
  const account = useCurrentAccount();
  const [isLoading, setIsLoading] = useState(false);
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const suiClient = useSuiClient();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    venue: "",
    date: "",
    ticketPrice: "",
    maxTickets: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const MAX_U64 = 18446744073709551615n;
  const MAX_SUI_PRICE = 18446.74; // ~u64 max / 1e9
  const MAX_TICKETS = 1000000; // reasonable limit

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = "Event name is required";
    } else if (formData.name.length > 200) {
      newErrors.name = "Event name must be less than 200 characters";
    }

    // Description validation
    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    } else if (formData.description.length > 1000) {
      newErrors.description = "Description must be less than 1000 characters";
    }

    // Venue validation
    if (!formData.venue.trim()) {
      newErrors.venue = "Venue is required";
    } else if (formData.venue.length > 200) {
      newErrors.venue = "Venue must be less than 200 characters";
    }

    // Date validation
    if (!formData.date) {
      newErrors.date = "Date is required";
    } else {
      const selectedDate = new Date(formData.date);
      const now = new Date();
      if (selectedDate <= now) {
        newErrors.date = "Event date must be in the future";
      }
      const timestamp = Math.floor(selectedDate.getTime() / 1000);
      if (timestamp > Number(MAX_U64)) {
        newErrors.date = "Date is too far in the future";
      }
    }

    // Ticket price validation
    if (!formData.ticketPrice) {
      newErrors.ticketPrice = "Ticket price is required";
    } else {
      const price = parseFloat(formData.ticketPrice);
      if (isNaN(price) || price <= 0) {
        newErrors.ticketPrice = "Ticket price must be a positive number";
      } else if (price > MAX_SUI_PRICE) {
        newErrors.ticketPrice = `Ticket price cannot exceed ${MAX_SUI_PRICE} SUI`;
      }
    }

    // Max tickets validation
    if (!formData.maxTickets) {
      newErrors.maxTickets = "Max tickets is required";
    } else {
      const maxTickets = parseInt(formData.maxTickets);
      if (isNaN(maxTickets) || maxTickets <= 0) {
        newErrors.maxTickets = "Max tickets must be a positive integer";
      } else if (maxTickets > MAX_TICKETS) {
        newErrors.maxTickets = `Max tickets cannot exceed ${MAX_TICKETS}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    // Input sanitization
    let sanitizedValue = value;

    if (name === 'ticketPrice') {
      // Allow only valid decimal numbers
      if (value && !/^\d*\.?\d*$/.test(value)) {
        return; // Reject invalid input
      }
      // Limit decimal places
      if (value.includes('.')) {
        const parts = value.split('.');
        if (parts[1] && parts[1].length > 2) {
          sanitizedValue = parts[0] + '.' + parts[1].substring(0, 2);
        }
      }
    } else if (name === 'maxTickets') {
      // Allow only digits
      if (value && !/^\d*$/.test(value)) {
        return;
      }
    } else if (name === 'name' || name === 'venue') {
      // Limit length
      if (value.length > 200) {
        sanitizedValue = value.substring(0, 200);
      }
    } else if (name === 'description') {
      // Limit length
      if (value.length > 1000) {
        sanitizedValue = value.substring(0, 1000);
      }
    }

    setFormData((prev) => ({ ...prev, [name]: sanitizedValue }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (!account) {
      alert("Please connect your wallet first");
      return;
    }

    setIsLoading(true);
    try {
      // Find the actual Event Registry ID
      console.log("Finding Event Registry ID...");
      const eventRegistryId = await findActualEventRegistryId(suiClient);
      console.log("Found Event Registry ID:", eventRegistryId);
      if (!eventRegistryId) {
        throw new Error("Event Registry not found. Please try again.");
      }

      // Safe timestamp conversion
      const selectedDate = new Date(formData.date);
      const timestamp = Math.floor(selectedDate.getTime() / 1000);
      const dateTimestamp = BigInt(timestamp);

      // Safe price conversion to Mist
      const priceSui = parseFloat(formData.ticketPrice);
      const ticketPriceMist = BigInt(Math.floor(priceSui * 1_000_000_000));

      // Safe max tickets conversion
      const maxTickets = BigInt(parseInt(formData.maxTickets));

      // Final u64 validation
      if (dateTimestamp <= 0n || dateTimestamp > MAX_U64) {
        throw new Error("Invalid timestamp value");
      }
      if (ticketPriceMist <= 0n || ticketPriceMist > MAX_U64) {
        throw new Error("Invalid ticket price value");
      }
      if (maxTickets <= 0n || maxTickets > MAX_U64) {
        throw new Error("Invalid max tickets value");
      }

      const tx = new Transaction();
      tx.moveCall({
        package: PACKAGE_ID,
        module: "contract",
        function: "create_event",
        arguments: [
          tx.pure.string(formData.name.trim()),
          tx.pure.string(formData.description.trim()),
          tx.pure.string(formData.venue.trim()),
          tx.pure.u64(dateTimestamp),
          tx.pure.u64(ticketPriceMist),
          tx.pure.u64(maxTickets),
        ],
      });

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result) => {
            console.log("Event created successfully", result);
            alert(`Event "${formData.name}" created successfully!`);
            setFormData({
              name: "",
              description: "",
              venue: "",
              date: "",
              ticketPrice: "",
              maxTickets: "",
            });
            setErrors({});
            onSuccess();
          },
          onError: (error) => {
            console.error("Error creating event:", error);
            alert("Failed to create event. Please try again.");
          },
        }
      );
    } catch (error) {
      console.error("Error creating event:", error);
      alert(`Failed to create event: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-purple-900/30 to-blue-900/30 rounded-xl p-6 border border-purple-500/30">
      <h3 className="text-2xl font-bold text-purple-300 mb-4">
        Create New Event
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Event Name
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            className={`w-full px-3 py-2 bg-gray-800 border rounded-md text-white focus:outline-none focus:ring-2 ${
              errors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'
            }`}
            placeholder="Enter event name"
          />
          {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            required
            rows={3}
            className={`w-full px-3 py-2 bg-gray-800 border rounded-md text-white focus:outline-none focus:ring-2 ${
              errors.description ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'
            }`}
            placeholder="Enter event description"
          />
          {errors.description && <p className="text-red-400 text-sm mt-1">{errors.description}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Venue
          </label>
          <input
            type="text"
            name="venue"
            value={formData.venue}
            onChange={handleInputChange}
            required
            className={`w-full px-3 py-2 bg-gray-800 border rounded-md text-white focus:outline-none focus:ring-2 ${
              errors.venue ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'
            }`}
            placeholder="Enter venue location"
          />
          {errors.venue && <p className="text-red-400 text-sm mt-1">{errors.venue}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Date & Time
          </label>
          <input
            type="datetime-local"
            name="date"
            value={formData.date}
            onChange={handleInputChange}
            required
            className={`w-full px-3 py-2 bg-gray-800 border rounded-md text-white focus:outline-none focus:ring-2 ${
              errors.date ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'
            }`}
          />
          {errors.date && <p className="text-red-400 text-sm mt-1">{errors.date}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Ticket Price (SUI)
            </label>
            <input
              type="text"
              name="ticketPrice"
              value={formData.ticketPrice}
              onChange={handleInputChange}
              required
              className={`w-full px-3 py-2 bg-gray-800 border rounded-md text-white focus:outline-none focus:ring-2 ${
                errors.ticketPrice ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'
              }`}
              placeholder="0.1"
            />
            {errors.ticketPrice && <p className="text-red-400 text-sm mt-1">{errors.ticketPrice}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Max Tickets
            </label>
            <input
              type="text"
              name="maxTickets"
              value={formData.maxTickets}
              onChange={handleInputChange}
              required
              className={`w-full px-3 py-2 bg-gray-800 border rounded-md text-white focus:outline-none focus:ring-2 ${
                errors.maxTickets ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'
              }`}
              placeholder="100"
            />
            {errors.maxTickets && <p className="text-red-400 text-sm mt-1">{errors.maxTickets}</p>}
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || !account}
          className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white font-semibold py-3 px-4 rounded-md transition-colors flex items-center justify-center space-x-2"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>Creating Event...</span>
            </>
          ) : (
            <>
              <span>Create Event</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default CreateEventButton;
