import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const CARMA_API_KEY = process.env.CARMA_API_KEY;
const SHOPIFY_URL = `https://${process.env.SHOPIFY_STORE}/admin/api/${process.env.SHOPIFY_ADMIN_API}/graphql.json`;
const SHOPIFY_TOKEN = process.env.SHOPIFY_TOKEN;
const SHOPIFY_SHOP_ID = process.env.SHOPIFY_SHOP_ID;



async function fetchCarmaImpact() {
  const res = await fetch(
    `https://admin.carma.earth/api/temp-api/total-trees?user=${CARMA_API_KEY}`,
  );

  console.log("Carma API Response Status:", res.status);

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text);
  }

  const text = await res.text();

  const treeCount = Number(text.trim());

  console.log("Parsed Tree Count:", treeCount);

  if (Number.isNaN(treeCount)) {
    throw new Error(`Invalid tree count response: ${text}`);
  }

  return treeCount;
}



async function updateShopifyMetafield(treeCount) {
  const query = `
    mutation metafieldsSet($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields {
          id
          value
        }
        userErrors {
          message
        }
      }
    }
  `;

  const variables = {
    metafields: [
      {
        ownerId: `gid://shopify/Shop/${SHOPIFY_SHOP_ID}`,
        namespace: "carma",
        key: "impact_stats",
        value: treeCount.toString(),
        type: "single_line_text_field",
      },
    ],
  };

  const res = await fetch(SHOPIFY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": SHOPIFY_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  const json = await res.json();

  if (json.errors || json.data.metafieldsSet.userErrors.length) {
    console.error("Shopify Error:", JSON.stringify(json, null, 2));
  } else {
    console.log("Shopify Metafield Updated:", treeCount);
  }
}

async function updateCarmaStats() {
  try {
    const treeCount = await fetchCarmaImpact();
    await updateShopifyMetafield(treeCount);
  } catch (err) {
    console.error("Update failed:", err.message);
  }
}

updateCarmaStats();
