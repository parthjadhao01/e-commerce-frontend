import React from "react";
import MasterLayout from "../masterLayout/MasterLayout";
import Breadcrumb from "../components/Breadcrumb";
import CategoryLayer from "../components/CategoryLayer";
// import EmailLayer from "../components/EmailLayer";

const EmailPage = () => {
  return (
    <>
      {/* MasterLayout */}
      <MasterLayout>

        {/* Breadcrumb */}
        <Breadcrumb title="Categories" />

        {/* EmailLayer */}
        <CategoryLayer/>


      </MasterLayout>
    </>
  );
};

export default EmailPage;
