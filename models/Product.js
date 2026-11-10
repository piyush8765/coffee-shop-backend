const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        required: true
    },

    price: {
        type: Number,
        required: true
    },

    image: {
        type: String,
        required: true
    },

    category: {
        type: String,
        required: true
    },

    stock: {
        type: Number,
        default: 0
    },

    isAvailable: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

const Product = mongoose.model("Product", productSchema);

module.exports = Product;