import { NextRequest, NextResponse } from "next/server";

type MockScenario = "fail" | "warn" | "pass";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseScenario(raw: string | null): MockScenario {
  if (raw === "warn" || raw === "pass") return raw;
  return "fail";
}

function buildBaselineOrders() {
  return [
    {
      order_id: "ord_9948102",
      created_at: "2026-12-27T05:19:44.812Z",
      status: "settled",
      currency: "INR",
      customer: {
        id: "cust_44109",
        name: "Meera Deshmukh",
        tier: "enterprise",
      },
      items: [
        {
          sku: "KB-Q1P-BRN",
          title:
            "Keychron Q1 Pro QMK/VIA Wireless Custom Mechanical Keyboard (Carbon Black, Tactile Brown)",
          quantity: 1,
          unit_price: 4299.5,
        },
      ],
      pricing: {
        subtotal: 4299.5,
        discount: 0,
        tax: 773.91,
        total: 5073.41,
      },
      shipment: {
        carrier: "BlueDart Express",
        tracking_id: "BD948172635IN",
        dispatched_at: "2026-12-27T06:02:11.095Z",
      },
    },
    {
      order_id: "ord_9948103",
      created_at: "2026-12-27T06:11:03.277Z",
      status: "pending_dispatch",
      currency: "INR",
      customer: {
        id: "cust_51822",
        name: "Karanveer Gill",
        tier: "growth",
      },
      items: [
        {
          sku: "ANK-737-24K",
          title:
            "Anker 737 Power Bank (PowerCore 24K) 140W 3-Port Portable Charger with Smart Digital Display",
          quantity: 1,
          unit_price: 1850,
        },
      ],
      pricing: {
        subtotal: 1850,
        discount: 0,
        tax: 333,
        total: 2183,
      },
      shipment: {
        carrier: "Delhivery Surface",
        tracking_id: null,
        dispatched_at: null,
      },
    },
    {
      order_id: "ord_9948104",
      created_at: "2026-12-27T06:48:09.104Z",
      status: "settled",
      currency: "INR",
      customer: {
        id: "cust_60214",
        name: "Ananya Subramanian",
        tier: "starter",
      },
      items: [
        {
          sku: "USB-C-HUB-9P",
          title:
            "CalDigit TS4 Thunderbolt 4 Dock 18-Port Station with 98W Host Charging and 2.5GbE",
          quantity: 1,
          unit_price: 940.25,
        },
      ],
      pricing: {
        subtotal: 940.25,
        discount: 120.25,
        tax: 147.6,
        total: 967.6,
      },
      shipment: {
        carrier: "DTDC Air Cargo",
        tracking_id: "DT771029384IN",
        dispatched_at: "2026-12-27T07:01:55.631Z",
      },
    },
  ];
}

function buildFailPayload() {
  return {
    settlement_id: "stl_20261227_ap_south_0194",
    generated_at: "2026-12-27T07:14:22.418Z",
    orders: [
      {
        order_id: "ord_9948102",
        created_at: "2026-12-27T05:19:44.812Z",
        status: "settled",
        currency: null,
        customer: {
          id: "cust_44109",
          name: "Meera Deshmukh",
        },
        items: [
          {
            sku: "KB-Q1P-BRN",
            title:
              "Keychron Q1 Pro QMK/VIA Wireless Custom Mechanical Keyboard (Carbon Black, Tactile Brown)",
            quantity: 1,
            unit_price: 4299.5,
          },
        ],
        pricing: {
          subtotal: 4299.5,
          discount: 0,
          tax: 773.91,
          total: "4299.50",
        },
        tax_breakdown: {
          cgst: 386.95,
          sgst: 386.96,
          igst: 0,
        },
        shipment: {
          carrier: "BlueDart Express",
          tracking_id: "BD948172635IN",
          dispatched_at: "2026-12-27T06:02:11.095Z",
        },
      },
      {
        order_id: "ord_9948103",
        created_at: "2026-12-27T06:11:03.277Z",
        status: "pending_dispatch",
        currency: null,
        customer: {
          id: "cust_51822",
          name: "Karanveer Gill",
        },
        items: [
          {
            sku: "ANK-737-24K",
            title:
              "Anker 737 Power Bank (PowerCore 24K) 140W 3-Port Portable Charger with Smart Digital Display",
            quantity: 1,
            unit_price: 1850,
          },
        ],
        pricing: {
          subtotal: 1850,
          discount: 0,
          tax: 333,
          total: "2183.00",
        },
        tax_breakdown: {
          cgst: 166.5,
          sgst: 166.5,
          igst: 0,
        },
        shipment: {
          carrier: "Delhivery Surface",
          tracking_id: null,
          dispatched_at: null,
        },
      },
      {
        order_id: "ord_9948104",
        created_at: "2026-12-27T06:48:09.104Z",
        status: "settled",
        currency: null,
        customer: {
          id: "cust_60214",
          name: "Ananya Subramanian",
        },
        items: [
          {
            sku: "USB-C-HUB-9P",
            title:
              "CalDigit TS4 Thunderbolt 4 Dock 18-Port Station with 98W Host Charging and 2.5GbE",
            quantity: 1,
            unit_price: 940.25,
          },
        ],
        pricing: {
          subtotal: 940.25,
          discount: 120.25,
          tax: 147.6,
          total: "967.60",
        },
        tax_breakdown: {
          cgst: 73.8,
          sgst: 73.8,
          igst: 0,
        },
        shipment: {
          carrier: "DTDC Air Cargo",
          tracking_id: "DT771029384IN",
          dispatched_at: "2026-12-27T07:01:55.631Z",
        },
      },
    ],
    metadata: {
      api_version: "2026-10-01",
      page_size: 3,
      has_more: false,
      served_by_region: "ap-south-1",
    },
  };
}

function buildWarnPayload() {
  return {
    settlement_id: "stl_20261227_ap_south_0194",
    generated_at: "2026-12-27T07:14:22.418Z",
    orders: buildBaselineOrders(),
    audit_trail: [
      {
        event_id: "evt_88201",
        timestamp: "2026-12-27T05:20:01.114Z",
        actor: "settlement-worker-ap-south-1a",
        event: "batch.reconciliation.started",
        notes: "Validated 3 merchant payout ledgers against Razorpay settlement batch #4091.",
      },
      {
        event_id: "evt_88202",
        timestamp: "2026-12-27T06:02:14.908Z",
        actor: "carrier-webhook-ingestor",
        event: "shipment.manifest.synced",
        notes: "Synced airway bill BD948172635IN from BlueDart Express hub Mumbai-West.",
      },
      {
        event_id: "evt_88203",
        timestamp: "2026-12-27T06:11:09.332Z",
        actor: "warehouse-dispatch-svc",
        event: "shipment.awaiting_pickup",
        notes: "Order ord_9948103 staged at Bengaluru FC-02 bay 14 pending Delhivery surface pickup.",
      },
      {
        event_id: "evt_88204",
        timestamp: "2026-12-27T07:02:00.519Z",
        actor: "carrier-webhook-ingestor",
        event: "shipment.manifest.synced",
        notes: "Synced airway bill DT771029384IN from DTDC Air Cargo Chennai gateway.",
      },
      {
        event_id: "evt_88205",
        timestamp: "2026-12-27T07:14:22.402Z",
        actor: "settlement-worker-ap-south-1a",
        event: "batch.reconciliation.completed",
        notes: "Zero ledger discrepancies found across INR settlement accounts; ready for payout.",
      },
    ],
    metadata: {
      api_version: "2026-10-01",
      page_size: 3,
      has_more: false,
      served_by_region: "ap-south-1",
    },
  };
}

function buildPassPayload() {
  return {
    settlement_id: "stl_20261227_ap_south_0194",
    generated_at: "2026-12-27T07:14:22.418Z",
    orders: buildBaselineOrders(),
    metadata: {
      api_version: "2026-10-01",
      page_size: 3,
      has_more: false,
      served_by_region: "ap-south-1",
      schema_version: "2.1.0",
    },
  };
}

async function handleRequest(request: NextRequest) {
  const scenario = parseScenario(request.nextUrl.searchParams.get("scenario"));

  if (scenario === "pass") {
    // 30-45ms: equal or slightly faster than v1 (35-55ms)
    const delayMs = 30 + Math.floor(Math.random() * 16);
    await sleep(delayMs);
    return NextResponse.json(buildPassPayload(), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "https://app.pulsediff.dev",
        "X-Content-Type-Options": "nosniff",
        Vary: "Accept-Encoding",
        "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
      },
    });
  }

  if (scenario === "warn") {
    // 58-72ms: mild latency drift without crossing >50% + >40ms FAIL cutoff
    const delayMs = 58 + Math.floor(Math.random() * 15);
    await sleep(delayMs);
    return NextResponse.json(buildWarnPayload(), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, max-age=30, no-transform",
        "Access-Control-Allow-Origin": "https://app.pulsediff.dev",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // scenario === "fail": 70% fast (45-60ms), 30% stall (220-290ms)
  const isTailSpike = Math.random() >= 0.7;
  const delayMs = isTailSpike
    ? 220 + Math.floor(Math.random() * 71)
    : 45 + Math.floor(Math.random() * 16);

  await sleep(delayMs);

  return NextResponse.json(buildFailPayload(), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "Access-Control-Allow-Origin": "*",
      "X-Powered-By": "Express/4.18.2",
    },
  });
}

export async function GET(request: NextRequest) {
  return handleRequest(request);
}

export async function POST(request: NextRequest) {
  return handleRequest(request);
}
