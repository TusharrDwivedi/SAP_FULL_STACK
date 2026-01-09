
sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/MessageBox"
], function (Controller, Filter, FilterOperator, MessageBox) {
  "use strict";

  function buildVendorPath(sId) {
    // UUID (Edm.Guid) must be unquoted for OData V4
    const isGuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(sId);
    return isGuid ? `/Vendors(${sId})` : `/Vendors('${sId}')`;
  }

  return Controller.extend("project1.controller.vendordetail", {
    onInit: function () {
      const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
      if (!oRouter) {
        console.error("[vendordetail] Router not found. Check Component ownership and routing controlId.");
        return;
      }
      const ROUTE_NAME = "vendordetail";
      const oRoute = oRouter.getRoute(ROUTE_NAME);
      if (oRoute) {
        oRoute.attachPatternMatched(this._onRouteMatched, this);
      } else {
        oRouter.attachRouteMatched((oEvent) => {
          if (oEvent.getParameter("name") === ROUTE_NAME) this._onRouteMatched(oEvent);
        });
        console.warn("[vendordetail] getRoute('vendordetail') returned undefined. Verify manifest route names.");
      }
    },

    _onRouteMatched: function (oEvt) {
      const oArgs = oEvt.getParameter("arguments") || {};
      const sId = oArgs.id;
      if (!sId) {
        MessageBox.error("No vendor ID provided in route.");
        return;
      }

      const oView = this.getView();
      const sPath = buildVendorPath(sId);

      // ✅ Bind the page to the vendor entity (GUID unquoted) and explicitly select properties we need.
      oView.bindElement({
        path: sPath,
        parameters: {
          $select: "ID,vendorName,email,phone,companyName,category,address,city,state,zip,taxId,bankAccount,ifsc,status,createdAt,createdBy_ID"
        },
        events: {
          dataRequested: () => oView.setBusy(true),
          dataReceived: async (oEvent) => {
            oView.setBusy(false);

            // Check for request error
            const oCtx = oView.getBindingContext();
            if (!oCtx) {
              console.error("[vendordetail] Vendor binding context missing; element bind likely failed.");
              return;
            }

            try {
              const oVendor = await oCtx.requestObject(); // V4 read of bound object
              const sUserId = oVendor && oVendor.createdBy_ID;

              if (!sUserId) {
                // If undefined, log the full object to check property names
                console.warn("[vendordetail] createdBy_ID not found on Vendor. Object:", oVendor);
                MessageBox.information("No user linkage found for this vendor (createdBy_ID missing).");
                return;
              }

              // ✅ Filter child tables by createdBy_ID (user-owned data)
              const oAccBinding = this.byId("accountsTable")?.getBinding("items");
              const oTaxBinding = this.byId("taxTable")?.getBinding("items");

              if (oAccBinding) {
                oAccBinding.filter([ new Filter("createdBy_ID", FilterOperator.EQ, sUserId) ]);
              }
              if (oTaxBinding) {
                oTaxBinding.filter([ new Filter("createdBy_ID", FilterOperator.EQ, sUserId) ]);
              }
            } catch (e) {
              console.error("[vendordetail] Failed to read vendor object:", e);
            }
          }
        }
      });
    },

    formatDate: function (sDate) {
      return sDate ? new Date(sDate).toLocaleDateString() : "";
    },

    formatDateTime: function (sDateTime) {
      return sDateTime ? new Date(sDateTime).toLocaleString() : "";
    },
    
onNavBack: function () {
  const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
  oRouter.navTo("table"); // Replace "dashboard" with your previous route name
}

  });
});
