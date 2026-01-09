
sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/ui/core/Fragment"
], function (Controller, JSONModel, Fragment) {
  "use strict";

  /* -----------------------------------------------------------
   * Helpers
   * --------------------------------------------------------- */

  // Resolve the OData V4 model (unnamed or named as "odata")
  function _getServiceModel(that) {
    return (
      that.getOwnerComponent().getModel() ||
      that.getOwnerComponent().getModel("odata") ||
      that.getView().getModel() ||
      that.getView().getModel("odata")
    );
  }

  // Normalize backend statuses into chart labels (case-insensitive)
  function normalizeStatus(status) {
    const s = String(status || "").trim().toLowerCase();
    if (s === "approved") return "Approved";
    if (s === "pending")  return "Pending";
    if (s === "rejected" || s === "denied") return "Rejected";
    return "Unknown";
  }

  // Normalize category keys/labels to the six canonical labels used in UI
  function normalizeCategory(cat) {
    const s = String(cat || "").trim().toLowerCase();
    if (!s) return "Unspecified";
    if (s === "it" || s === "it services")                 return "IT Services";
    if (s === "monitoring")                                return "Monitoring";
    if (s === "finance")                                   return "Finance";
    if (s === "construction" || s === "construction firms")return "Construction Firms";
    if (s === "automotive" || s === "automotive companies")return "Automotive Companies";
    if (s === "banking" || s === "banking firms")          return "Banking Firms";
    return cat; // fallback to original if unknown
  }

  /* -----------------------------------------------------------
   * Controller
   * --------------------------------------------------------- */
  return Controller.extend("project1.controller.admin", {

    onInit: function () {
      // Local JSON model for dashboard tiles/charts
      const vm = new JSONModel({
        vendorCount: 0,
        vendorStatusData: [],   // [{ status, count }]
        vendorCategoryData: []  // [{ category, total }]
      });
      this.getView().setModel(vm, "vm");

      this._loadVendorData();
    },

    /**
     * Entry point: locate the OData model and load all dashboard data.
     * Uses unbatched groupId "$direct" to avoid $batch quirks during aggregates.
     */
    _loadVendorData: function () {
      const oModel = _getServiceModel(this);
      if (!oModel) {
        sap.ui.getCore().attachInit(() => {
          const retryModel = _getServiceModel(this);
          if (!retryModel) {
            console.error("[Admin] OData model not found. Check manifest 'serviceUrl' and model creation.");
            return;
          }
          this._runLoads(retryModel);
        });
        return;
      }
      this._runLoads(oModel);
    },

    _runLoads: function (oModel) {
      this._loadTotalVendors(oModel);
      this._loadStatusBreakdown(oModel);
      this._loadCategoryBreakdown(oModel);  // <-- NEW: pie chart data
    },

    /* ------------------------------
     * 1) TOTAL vendors
     * ---------------------------- */
    _loadTotalVendors: function (oModel) {
      const ctx = oModel.bindContext(
        "/Vendors?$apply=aggregate($count as total)",
        undefined,
        { $$groupId: "$direct" }
      );

      ctx.requestObject()
        .then(obj => {
          let total = 0;
          if (typeof obj?.total === "number") {
            total = obj.total;
          } else if (Array.isArray(obj?.value) && typeof obj.value[0]?.total === "number") {
            total = obj.value[0].total;
          }
          this.getView().getModel("vm").setProperty("/vendorCount", Number(total) || 0);
        })
        .catch(err => {
          console.warn("[Admin] Aggregate total failed; fallback to $count.", err);
          try {
            const ctx2 = oModel.bindContext("/Vendors/$count", undefined, { $$groupId: "$direct" });
            ctx2.requestObject()
              .then(n => this.getView().getModel("vm").setProperty("/vendorCount", Number(n) || 0))
              .catch(e2 => console.error("[Admin] Fallback total $count failed:", e2));
          } catch (e) {
            console.error("[Admin] Unexpected while requesting total $count:", e);
          }
        });
    },

    /* -------------------------------------
     * 2) STATUS breakdown (column chart)
     * ----------------------------------- */
    _loadStatusBreakdown: function (oModel) {
      const ctx = oModel.bindContext(
        "/Vendors?$apply=groupby((status),aggregate($count as total))",
        undefined,
        { $$groupId: "$direct" }
      );

      ctx.requestObject()
        .then(payload => {
          const rows = Array.isArray(payload?.value) ? payload.value : [];
          const map = new Map([["Approved", 0], ["Pending", 0], ["Rejected", 0]]);

          rows.forEach(r => {
            const key = normalizeStatus(r.status);
            const num = Number(r.total) || 0;
            if (map.has(key)) map.set(key, map.get(key) + num);
          });

          const approved = map.get("Approved") || 0;
          const pending  = map.get("Pending")  || 0;
          const rejected = map.get("Rejected") || 0;
          const total    = approved + pending + rejected;

          const chartData = [
            { status: "Approved", count: approved },
            { status: "Pending",  count: pending  },
            { status: "Rejected", count: rejected },
            { status: "Total",    count: total    }
          ].map(d => ({ status: d.status, count: Number(d.count) || 0 }));

          const vm = this.getView().getModel("vm");
          vm.setProperty("/vendorStatusData", chartData);
          vm.setProperty("/PendingApprovals",chartData[1].count)
          if (!vm.getProperty("/vendorCount")) vm.setProperty("/vendorCount", total);
        })
        .catch(err => {
          console.warn("[Admin] groupby(status) failed; falling back to filtered $count.", err);
          this._fallbackStatusCounts(oModel);
        });
    },

    _fallbackStatusCounts: function (oModel) {
      const requests = [
        { key: "Approved", path: "/Vendors/$count?$filter=status eq 'Approved'" },
        { key: "Pending",  path: "/Vendors/$count?$filter=status eq 'Pending'"  },
        { key: "Rejected", path: "/Vendors/$count?$filter=status eq 'Rejected'" },
        { key: "Denied",   path: "/Vendors/$count?$filter=status eq 'Denied'"   } // merged
      ];

      const calls = requests.map(({ key, path }) => {
        const ctx = oModel.bindContext(path, undefined, { $$groupId: "$direct" });
        return ctx.requestObject()
          .then(n => ({ key, count: Number(n) || 0 }))
          .catch(() => ({ key, count: 0 }));
      });

      Promise.all(calls)
        .then(results => {
          const approved = results.find(r => r.key === "Approved")?.count || 0;
          const pending  = results.find(r => r.key === "Pending")?.count || 0;
          const rejected = (results.find(r => r.key === "Rejected")?.count || 0)
                         + (results.find(r => r.key === "Denied")?.count || 0);
          const total    = approved + pending + rejected;

          const chartData = [
            { status: "Approved", count: approved },
            { status: "Pending",  count: pending  },
            { status: "Rejected", count: rejected },
            { status: "Total",    count: total    }
          ].map(d => ({ status: d.status, count: Number(d.count) || 0 }));

          const vm = this.getView().getModel("vm");
          vm.setProperty("/vendorStatusData", chartData);
          vm.setProperty("/vendorCount", total);
        })
        .catch(e => console.error("[Admin] Fallback status $count calls failed:", e));
    },

    /* -------------------------------------
     * 3) CATEGORY breakdown (pie chart)
     * ----------------------------------- */
    _loadCategoryBreakdown: function (oModel) {
      const ctx = oModel.bindContext(
        "/Vendors?$apply=groupby((category),aggregate($count as total))",
        undefined,
        { $$groupId: "$direct" }
      );

      ctx.requestObject()
        .then(payload => {
          const rows = Array.isArray(payload?.value) ? payload.value : [];

          let data = rows.map(r => ({
            category: normalizeCategory(r.category),
            total: Number(r.total) || 0
          }));

          // If no data returned, provide zeroed slices for the six canonical categories
          if (!data.length) {
            data = [
              "IT Services", "Monitoring", "Finance",
              "Construction Firms", "Automotive Companies", "Banking Firms"
            ].map(c => ({ category: c, total: 0 }));
          }

          // Sort descending by total for nicer visuals
          data.sort((a, b) => b.total - a.total);

          this.getView().getModel("vm").setProperty("/vendorCategoryData", data);
        })
        .catch(err => {
          console.warn("[Admin] groupby(category) failed; falling back to filtered $count per category.", err);
          this._fallbackCategoryCounts(oModel);
        });
    },

    _fallbackCategoryCounts: function (oModel) {
      // Support both keys (IT, Finance...) and labels (IT Services...) via OR filters
      const categories = [
        { label: "IT Services",            filter: "category eq 'IT' or category eq 'IT Services'" },
        { label: "Monitoring",             filter: "category eq 'Monitoring'" },
        { label: "Finance",                filter: "category eq 'Finance'" },
        { label: "Construction Firms",     filter: "category eq 'Construction' or category eq 'Construction Firms'" },
        { label: "Automotive Companies",   filter: "category eq 'Automotive' or category eq 'Automotive Companies'" },
        { label: "Banking Firms",          filter: "category eq 'Banking' or category eq 'Banking Firms'" }
      ];

      const calls = categories.map(c => {
        const path = `/Vendors/$count?$filter=${encodeURIComponent(c.filter)}`;
        const ctx = oModel.bindContext(path, undefined, { $$groupId: "$direct" });
        return ctx.requestObject()
          .then(n => ({ category: c.label, total: Number(n) || 0 }))
          .catch(() => ({ category: c.label, total: 0 }));
      });

      Promise.all(calls)
        .then(data => {
          data.sort((a, b) => b.total - a.total);
          this.getView().getModel("vm").setProperty("/vendorCategoryData", data);
        })
        .catch(e => console.error("[Admin] Fallback category $count calls failed:", e));
    },

    /* -----------------------------------------------------------
     * Navigation & UI actions
     * --------------------------------------------------------- */
    onNavigateToAllVendors: function () {
      this.getOwnerComponent().getRouter().navTo("table");
    },

    admindashboard: function () {
      sap.ui.core.UIComponent.getRouterFor(this).navTo("admin");
    },

    openList: function () {
      sap.ui.core.UIComponent.getRouterFor(this).navTo("table");
    },

    onlogout: function () {
      sap.ui.core.UIComponent.getRouterFor(this).navTo("RouteView1");
    },

    // Toggle the side navigation in ToolPage (id: tolPage)
    onCollapseExpandPress: function () {
      const oToolPage = this.byId("tolPage");  // <-- your ToolPage id in the view
      if (oToolPage) {
        oToolPage.setSideExpanded(!oToolPage.getSideExpanded());
      } else {
        console.warn("[Admin] ToolPage with id 'tolPage' not found. Check your view id.");
      }
    },

    // Open the "Invite/Add Vendor" dialog (fragment without binding)
    onOpenAddVendor: function () {
      var that = this;

      if (!this._pAddVendorDialog) {
        this._pAddVendorDialog = Fragment.load({
          name: "project1.view.invitevendor", // adjust path if different
          controller: this
        }).then(function (oDialog) {
          that.getView().addDependent(oDialog);
          return oDialog;
        });
      }

      this._pAddVendorDialog.then(function (oDialog) {
        oDialog.open();
      });
    },

    onAddVendorDialogClosed: function () {
      // Optional cleanup
    },

    onAddVendorCancel: function () {
      this._pAddVendorDialog.then(function (oDialog) {
        oDialog.close();
      });
    },
  });
});
