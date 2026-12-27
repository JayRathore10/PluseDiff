import { NextResponse } from "next/server";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildBaselinePayload() {
  return {
    settlement_id: "stl_20261227_ap_south_0194",
    generated_at: "2026-12-27T07:14:22.418Z",
    orders: [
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
    ],
    metadata: {
      api_version: "2026-10-01",
      page_size: 3,
      has_more: false,
    },
  };
}

async function handleRequest() {
  // Stable baseline latency: 35–55ms
  const delayMs = 35 + Math.floor(Math.random() * 21);
  await sleep(delayMs);

  return NextResponse.json(buildBaselinePayload(), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "https://app.pulsediff.dev",
      "X-Content-Type-Options": "nosniff",
      Vary: "Accept-Encoding",
    },
  });
}

export async function GET() {
  return handleRequest();
}

export async function POST() {
  return handleRequest();
}
