// Copyright (c) Mysten Labs, Inc.
// SPDX-License-Identifier: Apache-2.0

/// Module: contract
module contract_v2::contract;

use sui::coin::{Self, Coin};
use sui::balance::{Self, Balance};
use sui::sui::SUI;
use sui::event;
use sui::clock::{Self, Clock};
use sui::random::{Self, Random};
use sui::table::{Self, Table};
use std::string::{Self, String};
use std::vector;

// ==================== Constants ====================

/// Giá import ticket: 0.1 SUI = 100_000_000 MIST
const TICKET_PRICE: u64 = 100_000_000;

// ==================== Error Codes ====================

const EInsufficientPayment: u64 = 1;
const EInvalidAmount: u64 = 2;
const EEventNotActive: u64 = 3;
const EMaxTicketsReached: u64 = 4;
const EInvalidTicketPrice: u64 = 5;
const EUnauthorized: u64 = 6;
const EInvalidTicket: u64 = 7;

// ==================== Structs ====================

/// Ticketbox NFT
public struct Ticketbox has key, store {
    id: UID,
    code: String,       // Mã vé nhập từ Email
    event_name: String, // Tên sự kiện
    owner: address,
    seller: address,    // Seller when listed for sale
    is_listed: bool,    // Whether the ticket is listed for sale
    price: u64,        // Price when listed
}

/// Treasury để lưu SUI từ bán vé
public struct Treasury has key {
    id: UID,
    balance: Balance<SUI>,
}

/// Marketplace để lưu tickets đang bán
public struct Marketplace has key {
    id: UID,
    listings: Table<ID, Ticketbox>,
    ticket_ids: vector<ID>,
    sellers: Table<ID, address>,
     prices: Table<ID, u64>,// Track seller for each ticket
}

/// Event Registry để lưu tất cả events đã tạo
public struct EventRegistry has key {
    id: UID,
    event_ids: vector<ID>,
}



/// Admin capability
public struct AdminCap has key {
    id: UID,
}

/// Event struct để lưu thông tin sự kiện
public struct Event has key, store {
    id: UID,
    name: String,
    description: String,
    venue: String,
    date: u64,           // timestamp
    ticket_price: u64,
    max_tickets: u64,
    tickets_sold: u64,
    organizer: address,
    is_active: bool,
}

// TicketListing struct removed - using marketplace for all listings

/// Check-in record
public struct CheckInRecord has key, store {
    id: UID,
    ticket_id: ID,
    event_id: ID,
    attendee: address,
    check_in_time: u64,
    checked_in_by: address, // event staff
}

/// Transaction history record
public struct TransactionRecord has key, store {
    id: UID,
    transaction_type: String, // "purchase", "resale", "checkin"
    ticket_id: ID,
    event_id: ID,
    from_address: address,
    to_address: address,
    amount: u64,
    timestamp: u64,
}

// ==================== Events ====================

public struct TicketMinted has copy, drop {
    ticket_id: ID,
    buyer: address,
    price: u64,
}

public struct TicketListed has copy, drop {
    ticket_id: ID,
    seller: address,
    price: u64,
}

public struct TicketBought has copy, drop {
    ticket_id: ID,
    buyer: address,
    price: u64,
}

public struct EventCreated has copy, drop {
    event_id: ID,
    organizer: address,
    name: String,
}

public struct TicketPurchased has copy, drop {
    event_id: ID,
    ticket_id: ID,
    buyer: address,
    price: u64,
}

// Removed resale events

public struct TicketCheckedIn has copy, drop {
    record_id: ID,
    ticket_id: ID,
    event_id: ID,
    attendee: address,
    checked_in_by: address,
}

// ==================== Init Function ====================

fun init(ctx: &mut TxContext) {
    // Tạo Treasury
    transfer::share_object(Treasury {
        id: object::new(ctx),
        balance: balance::zero(),
    });

    // Tạo Marketplace
    transfer::share_object(Marketplace {
        id: object::new(ctx),
        listings: table::new(ctx),
        ticket_ids: vector::empty(),
        prices: table::new(ctx),
        sellers: table::new(ctx),
    });

    // Tạo Event Registry
    transfer::share_object(EventRegistry {
        id: object::new(ctx),
        event_ids: vector::empty(),
    });

    // Tạo AdminCap và gửi cho deployer
    transfer::transfer(
        AdminCap { id: object::new(ctx) },
        ctx.sender()
    );
}

// ==================== Public Functions ====================

/// Import ticket bằng cách nhập code và trả 0.1 SUI, list on marketplace
entry fun import_ticket(
    treasury: &mut Treasury,
    marketplace: &mut Marketplace,
    ticket_code: String,
    event_name: String,
    price: u64,
    payment: Coin<SUI>,
    ctx: &mut TxContext
) {
    let paid = coin::value(&payment);
    assert!(paid >= TICKET_PRICE, EInsufficientPayment);
    assert!(price > 0, EInvalidAmount);

    let paid_balance = coin::into_balance(payment);
    balance::join(&mut treasury.balance, paid_balance);

    let ticket = Ticketbox {
        id: object::new(ctx),
        code: ticket_code,
        event_name,
        owner: @0x0, // marketplace owns
        seller: ctx.sender(),
        is_listed: true,
        price,
    };

    let ticket_id = object::uid_to_inner(&ticket.id);

    table::add(&mut marketplace.listings, ticket_id, ticket);
    table::add(&mut marketplace.sellers, ticket_id, ctx.sender());
    vector::push_back(&mut marketplace.ticket_ids, ticket_id);

    // Create transaction record
    let record = TransactionRecord {
        id: object::new(ctx),
        transaction_type: string::utf8(b"import"),
        ticket_id,
        event_id: object::id_from_address(@0x0), // no event for imported tickets
        from_address: @0x0,
        to_address: ctx.sender(),
        amount: paid,
        timestamp: 0, // will be set by frontend
    };

    event::emit(TicketMinted {
        ticket_id,
        buyer: ctx.sender(),
        price: paid,
    });

    transfer::public_transfer(record, ctx.sender());
}

entry fun list_ticket(
    marketplace: &mut Marketplace,
    mut ticket: Ticketbox,
    price: u64,
    ctx: &mut TxContext
) {
    assert!(ticket.owner == ctx.sender(), EUnauthorized);
    assert!(price > 0, EInvalidAmount);

    let ticket_id = object::uid_to_inner(&ticket.id);

    // cập nhật ticket
    ticket.owner = @0x0;
    ticket.seller = ctx.sender();
    ticket.price = price;
    ticket.is_listed = true;

    // marketplace ghi nhận listing
    table::add(&mut marketplace.listings, ticket_id, ticket);
    table::add(&mut marketplace.sellers, ticket_id, ctx.sender());
    table::add(&mut marketplace.prices, ticket_id, price);
    vector::push_back(&mut marketplace.ticket_ids, ticket_id);

    event::emit(TicketListed {
        ticket_id,
        seller: ctx.sender(),
        price,
    });
}

/// Mua ticket từ marketplace
entry fun buy_ticket(
    ticket_id: ID,
    payment: Coin<SUI>,
    marketplace: &mut Marketplace,
    ctx: &mut TxContext
) {
    // Check if ticket exists
    if (!table::contains(&marketplace.listings, ticket_id)) {
        transfer::public_transfer(payment, ctx.sender());
        abort EInvalidTicket
    };

    // Check payment value
    let price = *table::borrow(&marketplace.prices, ticket_id);
    let payment_value = coin::value(&payment);
    if (payment_value < price) {
        transfer::public_transfer(payment, ctx.sender());
        abort EInsufficientPayment
    };

    // Now proceed with purchase
    let mut ticket = table::remove(&mut marketplace.listings, ticket_id);
    let seller = table::remove(&mut marketplace.sellers, ticket_id);
    table::remove(&mut marketplace.prices, ticket_id);

    // Remove from ticket_ids vector
    let mut i = 0;
    let len = vector::length(&marketplace.ticket_ids);
    while (i < len) {
        if (*vector::borrow(&marketplace.ticket_ids, i) == ticket_id) {
            vector::remove(&mut marketplace.ticket_ids, i);
            break
        };
        i = i + 1;
    };

    // Transfer payment to the seller
    transfer::public_transfer(payment, seller);

    // Set owner to buyer
    ticket.owner = ctx.sender();

    // Create transaction record
    let record = TransactionRecord {
        id: object::new(ctx),
        transaction_type: string::utf8(b"buy"),
        ticket_id,
        event_id: object::id_from_address(@0x0), // marketplace ticket
        from_address: seller,
        to_address: ctx.sender(),
        amount: price,
        timestamp: 0, // will be set by frontend
    };

    event::emit(TicketBought {
        ticket_id,
        buyer: ctx.sender(),
        price,
    });

    transfer::public_transfer(record, ctx.sender());
    transfer::public_transfer(ticket, ctx.sender());
}



/// Tạo sự kiện mới (backward compatible version)
entry fun create_event(
    name: String,
    description: String,
    venue: String,
    date: u64,
    ticket_price: u64,
    max_tickets: u64,
    ctx: &mut TxContext
) {
    assert!(ticket_price > 0, EInvalidTicketPrice);
    assert!(max_tickets > 0, EInvalidAmount);

    let event_id = object::new(ctx);
    let event_id_copy = object::uid_to_inner(&event_id);

    let event = Event {
        id: event_id,
        name,
        description,
        venue,
        date,
        ticket_price,
        max_tickets,
        tickets_sold: 0,
        organizer: ctx.sender(),
        is_active: true,
    };

    event::emit(EventCreated {
        event_id: event_id_copy,
        organizer: ctx.sender(),
        name,
    });

    transfer::share_object(event);
    transfer::share_object(EventRegistry {
        id: object::new(ctx),
        event_ids: vector::empty(),
    });
}

/// Tạo sự kiện mới với registry (new version)
entry fun create_event_with_registry(
    registry: &mut EventRegistry,
    name: String,
    description: String,
    venue: String,
    date: u64,
    ticket_price: u64,
    max_tickets: u64,
    ctx: &mut TxContext
) {
    assert!(ticket_price > 0, EInvalidTicketPrice);
    assert!(max_tickets > 0, EInvalidAmount);

    let event_id = object::new(ctx);
    let event_id_copy = object::uid_to_inner(&event_id);

    let event = Event {
        id: event_id,
        name,
        description,
        venue,
        date,
        ticket_price,
        max_tickets,
        tickets_sold: 0,
        organizer: ctx.sender(),
        is_active: true,
    };

    // Thêm event ID vào registry
    vector::push_back(&mut registry.event_ids, event_id_copy);

    event::emit(EventCreated {
        event_id: event_id_copy,
        organizer: ctx.sender(),
        name,
    });

    transfer::share_object(event);
}

/// Mua vé cho sự kiện
entry fun buy_event_ticket(
    event: &mut Event,
    treasury: &mut Treasury,
    payment: Coin<SUI>,
    r: &Random,
    ctx: &mut TxContext
) {
    assert!(event.is_active, EEventNotActive);
    assert!(event.tickets_sold < event.max_tickets, EMaxTicketsReached);

    let paid = coin::value(&payment);
    assert!(paid >= event.ticket_price, EInsufficientPayment);

    // Thêm tiền vào treasury
    let paid_balance = coin::into_balance(payment);
    balance::join(&mut treasury.balance, paid_balance);

    // Tăng số vé đã bán
    event.tickets_sold = event.tickets_sold + 1;

    // Tạo QR code ngẫu nhiên
    let mut generator = random::new_generator(r, ctx);
    let random_value = random::generate_u64(&mut generator);
    let mut qr_code = string::utf8(b"QR-");
    let code_str = u64_to_string(random_value % 1000000);
    string::append(&mut qr_code, code_str);
    // Tạo ticket NFT
    let ticket_id = object::new(ctx);
    let ticket_id_copy = object::uid_to_inner(&ticket_id);

    let ticket = Ticketbox {
        id: ticket_id,
        code: qr_code,
        event_name: event.name,
        owner: ctx.sender(),
        seller: @0x0,
        is_listed: false,
        price: 0,
    };

    // Create transaction record
    let record = TransactionRecord {
        id: object::new(ctx),
        transaction_type: string::utf8(b"purchase"),
        ticket_id: ticket_id_copy,
        event_id: object::uid_to_inner(&event.id),
        from_address: @0x0, // from event organizer
        to_address: ctx.sender(),
        amount: paid,
        timestamp: 0, // will be set by frontend
    };

    event::emit(TicketPurchased {
        event_id: object::uid_to_inner(&event.id),
        ticket_id: ticket_id_copy,
        buyer: ctx.sender(),
        price: paid,
    });

    transfer::public_transfer(record, ctx.sender());
    transfer::public_transfer(ticket, ctx.sender());
}



// Resale functions removed - using marketplace for all ticket listings

/// Check-in ticket (staff function)
entry fun check_in_ticket(
    ticket: &mut Ticketbox,
    event: &Event,
    staff_address: address,
    clock: &Clock,
    ctx: &mut TxContext
) {
    // Only event organizer or designated staff can check in
    assert!(event.organizer == ctx.sender() || staff_address == ctx.sender(), EUnauthorized);

    let record_id = object::new(ctx);
    let record_id_copy = object::uid_to_inner(&record_id);

    let check_in_time = clock::timestamp_ms(clock) / 1000;

    let record = CheckInRecord {
        id: record_id,
        ticket_id: object::uid_to_inner(&ticket.id),
        event_id: object::uid_to_inner(&event.id),
        attendee: ticket.owner,
        check_in_time,
        checked_in_by: ctx.sender(),
    };

    event::emit(TicketCheckedIn {
        record_id: record_id_copy,
        ticket_id: object::uid_to_inner(&ticket.id),
        event_id: object::uid_to_inner(&event.id),
        attendee: ticket.owner,
        checked_in_by: ctx.sender(),
    });

    transfer::public_transfer(record, ctx.sender());
}



/// Convert u64 to string
fun u64_to_string(value: u64): String {
    if (value == 0) {
        return string::utf8(b"0")
    };

    let mut buffer = vector::empty<u8>();
    let mut n = value;

    while (n > 0) {
        let digit = ((n % 10) as u8) + 48; // ASCII '0' = 48
        vector::push_back(&mut buffer, digit);
        n = n / 10;
    };

    vector::reverse(&mut buffer);
    string::utf8(buffer)
}

// ==================== Tests ====================

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}
