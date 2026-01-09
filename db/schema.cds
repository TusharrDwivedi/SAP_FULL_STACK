namespace vendor;


entity userdetails {
    key ID            : UUID;
    name              : String(20);
    email             : String(100);
    password          : String(20);
}


entity Vendors {
    key ID            : UUID;
    vendorName        : String(100);
    email             : String(100);
    phone             : String(20);
    companyName       : String(100);
    category          : String(50);       
    address           : String(255);
    city              : String(50);
    state             : String(50);
    zip               : String(10);
    taxId             : String(50);
    bankAccount       : String(30);
    ifsc              : String(20);
    status            : String(20);       
    createdAt         : Timestamp;
    createdBy         : Association to userdetails;
}


entity Accounts {

  key ID            : UUID;
  Accountholde      : String(30);
  accountNumber     : String(30);
  ifsc              : String(20);
  bankName          : String(100);
  accountType       : String(20);       
  status            : String(20);  
  createdAt           : Timestamp;
  createdBy         : Association to userdetails;
}


entity TaxIds {

  key ID            : UUID;
  name              :String(50);
  taxType           : String(20);       
  taxId             : String(50);
  country           : String(2);        
  stateCode         : String(10);       
  effectiveFrom     : Date;
  effectiveTo       : Date;  
  status            : String(20);       
  createdAt         : Timestamp;
  createdBy         : Association to userdetails;
  
}