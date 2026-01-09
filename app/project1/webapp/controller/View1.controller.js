sap.ui.define([
    "sap/ui/core/mvc/Controller"
], (Controller) => {
    "use strict";

    return Controller.extend("project1.controller.View1", {
        onInit() {
        },
        onRegister: function () {
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("registration");
        },
        onLogin: function () {
    var email = this.byId("emailInput").getValue();
    var password = this.byId("passwordInput").getValue();

    if (!email || !password) {
        sap.m.MessageBox.error("Please enter both Email and Password.");
        return;
    }

    var oModel = this.getOwnerComponent().getModel(); // OData V4 model
    var oListBinding = oModel.bindList("/userdetails");

    oListBinding.requestContexts().then(function (aContexts) {
        var oUser = null;

        aContexts.forEach(function (oContext) {
            var oData = oContext.getObject();
            if (oData.email === email && oData.password === password) {
                oUser = oData;
            }
        });

        

if (oUser) {
    sap.m.MessageToast.show("Login successful!");

    // ✅ Save user ID in sessionStorage
    window.sessionStorage.setItem("loggedUserId", oUser.ID);

    // Navigate to dashboard
    sap.ui.core.UIComponent.getRouterFor(this).navTo("dashboard");
}

 else {
            sap.m.MessageBox.error("Invalid credentials.");
        }
    }.bind(this));
},

        onAdminLogin:function(){
             var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("admin");

        }


    });
});