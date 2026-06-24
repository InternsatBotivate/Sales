export const initializeDummyData = () => {
  if (typeof window === "undefined") return;

  const dbState = localStorage.getItem("dummy_db_state");
  if (dbState) {
    try {
      const parsed = JSON.parse(dbState);
      if (parsed.version === 11) {
        // Just ensure user table is set
        parsed['USER'] = [
          { id: 1, Username: "admin", Password: "admin123", Role: "ADMIN", "Page Acess": "all", Firm_Name: "all" },
          { id: 2, Username: "user1", Password: "password", Role: "USER", "Page Acess": "Order Form, Dashboard", Firm_Name: "Dummy Corp A" }
        ];
        localStorage.setItem("dummy_db_state", JSON.stringify(parsed));
        return;
      }
    } catch (e) {
      console.error("Error parsing dummy db state", e);
    }
  }

  // Helper functions for random data
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const randItem = (arr) => arr[randInt(0, arr.length - 1)];
  const randDate = (daysAgo) => {
    const d = new Date();
    d.setDate(d.getDate() - randInt(0, daysAgo));
    return d.toISOString().replace('T', ' ').slice(0, 19);
  };
  const randDateOnly = (daysAgo) => randDate(daysAgo).slice(0, 10);

  const partyNames = ["Alpha Industries", "Beta LLC", "Gamma INC", "Delta Corp", "Epsilon Enterprises", "Zeta Tech", "Eta Logistics"];
  const products = ["Alumina Powder", "Iron Ore", "Silica Sand", "Coal", "Limestone", "Gypsum"];
  const transportTypes = ["FOR", "Ex Factory", "Ex Factory But paid by Us", "Owned Truck"];
  const firms = ["Dummy Corp A", "Dummy Corp B", "Dummy Corp C"];

  const initialData = {
    version: 3,
    "USER": [
      { id: 1, Username: "admin", Password: "admin123", Role: "ADMIN", "Page Acess": "all", Firm_Name: "all" },
      { id: 2, Username: "user1", Password: "password", Role: "USER", "Page Acess": "Order Form, Dashboard", Firm_Name: "Dummy Corp A" }
    ],
    "MASTER": [
      { id: 1, "Firm Name": "Dummy Corp A", "Party Name": "Alpha Industries", "Address": "123 Alpha St, NY", "GST Number": "01ALPHA2345B1Z1", "Customer Category": "VIP", "Type of PI": "100% Advance", "Marketing Sales Person": "John Doe", "Product Name": "Alumina Powder", "UOM": "Ton", "Transporter Name": "Speedy Logistics" },
      { id: 2, "Firm Name": "Dummy Corp B", "Party Name": "Beta LLC", "Address": "456 Beta Ave, CA", "GST Number": "02BETA6789C2Z2", "Customer Category": "Regular", "Type of PI": "50% Advance", "Marketing Sales Person": "Jane Smith", "Product Name": "Iron Ore", "UOM": "Kg", "Transporter Name": "Fast Track Transport" },
    ],
    "ORDER RECEIPT": [],
    "DELIVERY": [],
    "DISPATCH": [],
    "POST DELIVERY": [],
    "Material Return": [],
    "po_pi_records": [],
    "po_logistics_plans": [],
    "po_logistics_splits": []
  };

  // Generate 200 ORDER RECEIPT records
  for (let i = 1; i <= 200; i++) {
    const doNumber = `DO-${1000 + i}`;
    const poNumber = `PO-${9000 + i}`;
    const partyName = randItem(partyNames);
    const productName = randItem(products);
    const firmName = randItem(firms);
    const transport = randItem(transportTypes);
    const qty = randInt(10, 500);
    const rate = randInt(100, 5000);
    const transportRate = randInt(100, 500);

    const targetStage = i % 14;

    let hasActual1 = targetStage >= 1;
    let hasActual2 = targetStage >= 2;
    let hasCheckDelivery = targetStage >= 3;
    let logisticsStatus = "Pending Arrangement";
    if (targetStage >= 4) logisticsStatus = "Pending Approval";
    if (targetStage >= 5) logisticsStatus = "Approved";

    let hasDispatch = targetStage >= 6;
    let hasDispatchActual1 = targetStage >= 7;
    let hasDispatchActual2 = targetStage >= 8;
    let hasDispatchActual3 = targetStage >= 9;
    let hasDispatchActual4 = targetStage >= 10;
    let hasBiltyUpdateActual = targetStage >= 12;
    let hasFullkitting = targetStage >= 13;
    
    let isMaterialReturn = targetStage >= 11 && i % 2 !== 0; // some go to return
    let hasMaterialReturnActual5 = targetStage >= 12 && isMaterialReturn;
    let hasDebitNote = targetStage >= 13 && isMaterialReturn;

    const orderRecord = {
      id: i,
      "Timestamp": randDate(30),
      "DO-Delivery Order No.": doNumber,
      "PARTY PO NO (As Per Po Exact)": poNumber,
      "Party Names": partyName,
      "Party Name": partyName,
      "Product Name": productName,
      "Quantity": qty,
      "Rate Of Material": rate,
      "Type Of Transporting": transport,
      "Order Received From": randItem(["CRR ENQUIRY", "NBD", "Agent"]),
      "Type Of Measurement": randItem(["Ton", "Kg", "SQN"]),
      "Contact Person Name": `Contact ${i}`,
      "Contact Person WhatsApp No.": `98765${randInt(10000, 99999)}`,
      "Total PO Basic Value": qty * rate,
      "Payment to Be Taken": randItem(["Yes", "No"]),
      "Advance": randInt(0, 100),
      "Basic": randInt(0, 50),
      "Status": hasDispatchActual4 ? "Completed" : hasActual1 ? "In Progress" : "New Order",
      "Firm Name": firmName,
      "Expected Delivery Date": randDateOnly(10),
      "Planned 1": randDateOnly(25),
      "Actual 1": hasActual1 ? randDate(20) : null,
      "Planned 2": randDateOnly(18),
      "Actual 2": hasActual2 ? randDate(15) : null,
      "check_delivery_actual": hasCheckDelivery ? randDate(14) : null,
      "check_delivery_in_stock_or_not": hasCheckDelivery ? "In Stock" : null,
      "logistics_status": logisticsStatus,
      "logistics_approved_qty": targetStage >= 5 ? qty : 0,
      "Planned 3": randDateOnly(12),
      "Actual 3": hasDispatchActual1 ? randDate(10) : null,
      "Planned 4": randDateOnly(5),
      "Actual 4": hasDispatchActual4 ? randDate(2) : null,
      "TC Required": randItem(["Yes", "No"])
    };
    initialData["ORDER RECEIPT"].push(orderRecord);

    if (targetStage >= 4) {
      initialData["po_logistics_plans"].push({
        id: i,
        po_id: i,
        mode: "single",
        status: targetStage >= 5 ? "Approved" : "Pending Approval",
        created_by: "admin"
      });
      
      let splitStatus = "Checked";
      if (hasDispatch) splitStatus = "Dispatched";
      if (hasDispatchActual3) splitStatus = "Accounts Approved";
      if (hasDispatchActual4) splitStatus = "Logistic Completed";
      
      initialData["po_logistics_splits"].push({
        id: i,
        plan_id: i,
        po_id: i,
        transporter_name: randItem(["Speedy Logistics", "Fast Track Transport", "Global Freight"]),
        vehicle_details: "Per MT",
        rate: randInt(100, 500),
        allocated_qty: qty,
        status: splitStatus,
        created_at: randDate(13)
      });
    }

    if (hasDispatch) {
      initialData["DISPATCH"].push({
        id: initialData["DISPATCH"].length + 1,
        "D-Sr Number": `DSR-${1000 + i}`,
        "Delivery Order No.": doNumber,
        "po_id": i,
        "Party Name": partyName,
        "Product Name": productName,
        "Qty To Be Dispatched": qty,
        "Planned1": randDate(15),
        "Actual Truck Qty": qty,
        "Transporter Name": transport === "By Company" ? "Company Fleet" : "Third Party Logistics",
        "Truck No.": `TRK-${3000 + i}`,
        "Bilty No.": hasDispatchActual3 ? `B-${8000 + i}` : null,
        "Type Of Transporting": transport,
        "Type Of Transporting  ": transport,
        "Type Of Rate": "Per Matric Ton rate",
        "Transport Rate @Per Matric Ton": transportRate,
        "Fullkitting Actual": hasFullkitting ? randDate(1) : null,
        "Fullkitting Amount": hasFullkitting ? transportRate * qty : null,
        "Fullkitting Status": hasFullkitting ? "Yes" : null,
        "Trust Certificate Made": Math.random() > 0.5 ? "https://example.com/dummy-cert.pdf" : null,
        "TC Required": orderRecord["TC Required"],
        "Planned1": randDateOnly(30),
        "Actual1": hasDispatchActual1 ? randDate(28) : null,
        "Planned2": randDateOnly(25),
        "Actual2": hasDispatchActual2 ? randDate(23) : null,
        "Planned3": randDateOnly(20),
        "Actual3": hasDispatchActual3 ? randDate(18) : null,
        "Planned4": randDateOnly(15),
        "Actual4": hasDispatchActual4 ? randDate(12) : null,
      });

      const hasDelivery = targetStage >= 11;
      
      if (hasDelivery) {
        const billNo = `INV-${5000 + i}`;
        initialData["DELIVERY"].push({
          id: initialData["DELIVERY"].length + 1,
          "D-Sr Number": `DSR-${1000 + i}`,
          "Timestamp": randDate(20),
          "Delivery Order No.": doNumber,
          "Party Name": partyName,
          "Product Name": productName,
          "Quantity Delivered.": qty,
          "Quantity Delivered": qty,
          "Bill No.": billNo,
          "Rate Of Material": rate,
          "Type Of Transporting": transport,
          "Planned 1": randDateOnly(20),
          "Actual 1": hasDispatchActual1 ? randDate(18) : null,
          "Planned 2": randDateOnly(15),
          "Actual 2": hasDispatchActual2 ? randDate(13) : null,
          "Planned 3": randDateOnly(10),
          "Actual3": hasBiltyUpdateActual ? randDate(8) : null,
          "Planned 4": randDateOnly(5),
          "Actual4": hasDispatchActual4 ? randDate(2) : null,
          "Bilty No.": hasDispatchActual3 ? `B-${8000 + i}` : null,
          "Bilty Number.": hasDispatchActual3 ? `B-${8000 + i}` : null,
        });

        if (hasDispatchActual2) {
          initialData["POST DELIVERY"].push({
            id: initialData["POST DELIVERY"].length + 1,
            "Timestamp": randDate(15),
            "Order No.": doNumber,
            "Bill No.": billNo,
            "Party Name": partyName,
            "Total Bill Amount": qty * rate,
            "Planned": randDateOnly(10),
            "Actual": hasBiltyUpdateActual ? randDate(5) : null,
          });
        }
      }
    }

    if (targetStage >= 11 && i % 3 === 0) {
      initialData["po_pi_records"].push({
        id: initialData["po_pi_records"].length + 1,
        po_number: doNumber,
        pi_number: `PI-${9000 + i}`,
        status: i % 2 === 0 ? "Pending" : "Received",
        amount: rate * qty,
        created_at: randDate(5),
        pi_date: randDateOnly(5)
      });
    }

    let createMaterialReturnRecord = i % 8 === 0;
    if (createMaterialReturnRecord) {
      const mrStage = i % 6; // 0 to 5 defines how far the material return has progressed
      
      initialData["Material Return"].push({
        id: initialData["Material Return"].length + 1,
        "Time Stamp": randDate(3),
        "Invoice Number": hasDispatchActual4 ? `INV-${5000 + i}` : null,
        "D.O Number": doNumber,
        "Party Name": partyName,
        "Product Name": productName,
        "Qty": Math.floor(qty / 2) || 1,
        "Reason Of Material Return": "Material Return",
        "Actual5": mrStage >= 1 ? randDate(2) : null,
        "Planned": mrStage >= 1 ? randDateOnly(2) : null,
        "Actual": mrStage >= 2 ? randDate(1) : null,
        "Planned2": mrStage >= 2 ? randDateOnly(2) : null,
        "Actual2": mrStage >= 3 ? randDate(1) : null,
        "Planned3": mrStage >= 3 ? randDateOnly(2) : null,
        "Actual3": mrStage >= 4 ? randDate(1) : null,
        "Planned4": mrStage >= 4 ? randDateOnly(2) : null,
        "Actual4": mrStage >= 5 ? randDate(1) : null,
      });
    }
  }

  initialData.version = 11;
  localStorage.setItem("dummy_db_state", JSON.stringify(initialData));
  console.log("Mock database initialized with 200 rows of deterministic target-stage dummy data (version 11).");
};

// Execute immediately upon import (useful for Next.js Fast Refresh)
if (typeof window !== "undefined") {
  initializeDummyData();
  setTimeout(() => {
    window.dispatchEvent(new Event('refresh-sidebar-counts'));
  }, 500);
}
