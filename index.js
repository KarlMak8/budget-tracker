require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { Configuration, PlaidApi, PlaidEnvironments } = require("plaid");

const app = express();
app.use(cors());
app.use(express.json());

// -----------------------------
// Configure Plaid client
// -----------------------------
const config = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV || "sandbox"],
  baseOptions: {
    headers: {
      "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
      "PLAID-SECRET": process.env.PLAID_SECRET,
    },
  },
});
const plaidClient = new PlaidApi(config);

// -----------------------------
// Step 1: Create link token
// -----------------------------
async function handleCreateLinkToken(req, res) {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: "user-id-123" },
      client_name: "Budget Tracker",
      products: ["transactions"],
      country_codes: ["US"],
      language: "en",
    });
    console.log("✅ Plaid link token created:", response.data.link_token);
    res.json({ link_token: response.data.link_token });
  } catch (err) {
    console.error("❌ Error creating link token:", err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || err.message });
  }
}

// Make sure **both GET and POST** point to the same function
app.get("/api/create_link_token", handleCreateLinkToken);
app.post("/api/create_link_token", handleCreateLinkToken);

async function handleCreateLinkToken(req, res) {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: "user-id-123" },
      client_name: "Budget Tracker",
      products: ["transactions"],
      country_codes: ["US"],
      language: "en",
    });
    console.log("✅ Link token created:", response.data.link_token);
    res.json({ link_token: response.data.link_token });
  } catch (err) {
    console.error("❌ Plaid error:", err);
    res.status(500).json({ error: err.message });
  }
}


// -----------------------------
// Step 2: Exchange public token
// -----------------------------
let ACCESS_TOKEN = null;

app.post("/api/exchange_public_token", async (req, res) => {
  try {
    const { public_token } = req.body;
    if (!public_token) return res.status(400).json({ error: "Missing public_token" });

    const response = await plaidClient.itemPublicTokenExchange({ public_token });
    ACCESS_TOKEN = response.data.access_token;

    console.log("✅ Received access token:", ACCESS_TOKEN);
    res.json({ access_token: ACCESS_TOKEN });
  } catch (err) {
    console.error("❌ Error exchanging public token:", err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

// -----------------------------
// Step 3: Fetch transactions
// -----------------------------
app.get("/api/transactions", async (req, res) => {
  try {
    if (!ACCESS_TOKEN) return res.status(400).json({ error: "No access token yet" });

    const startDate = "2023-01-01";
    const endDate = new Date().toISOString().split("T")[0];

    const response = await plaidClient.transactionsGet({
      access_token: ACCESS_TOKEN,
      start_date: startDate,
      end_date: endDate,
      options: { count: 20, offset: 0 },
    });

    const txns = response.data.transactions.map((t) => ({
      id: t.transaction_id,
      name: t.name,
      amount: t.amount,
      date: t.date,
      category: t.category ? t.category.join(", ") : "Other",
    }));

    console.log(`✅ Sent ${txns.length} transactions`);
    res.json(txns);
  } catch (err) {
    console.error("❌ Error fetching transactions:", err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

// -----------------------------
// Start server on all interfaces
// -----------------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, "localhost", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
