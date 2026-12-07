
const ContactEnquiry = require("../models/ContactEnquiry");

// Customer: Submit Contact Enquiry
const createContactEnquiry = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "Please fill all fields",
      });
    }

    const enquiry = await ContactEnquiry.create({
      name,
      email,
      subject,
      message,
    });

    res.status(201).json({
      success: true,
      message: "Your message has been submitted successfully",
      enquiry,
    });
  } catch (error) {
    console.error("Contact Enquiry Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to submit contact enquiry",
    });
  }
};

// Admin: Get All Contact Enquiries
const getAllContactEnquiries = async (req, res) => {
  try {
    const enquiries = await ContactEnquiry.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      enquiries,
    });
  } catch (error) {
    console.error("Get Contact Enquiries Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch contact enquiries",
    });
  }
};

// Admin: Update Enquiry Status
const updateContactEnquiryStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["new", "read"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid enquiry status",
      });
    }

    const enquiry = await ContactEnquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Contact enquiry not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Enquiry status updated successfully",
      enquiry,
    });
  } catch (error) {
    console.error("Update Contact Enquiry Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update enquiry status",
    });
  }
};

// Admin: Delete Contact Enquiry
const deleteContactEnquiry = async (req, res) => {
  try {
    const enquiry = await ContactEnquiry.findByIdAndDelete(
      req.params.id
    );

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Contact enquiry not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Contact enquiry deleted successfully",
    });
  } catch (error) {
    console.error("Delete Contact Enquiry Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete contact enquiry",
    });
  }
};

module.exports = {
  createContactEnquiry,
  getAllContactEnquiries,
  updateContactEnquiryStatus,
  deleteContactEnquiry,
};
