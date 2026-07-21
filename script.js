"use strict";

document.documentElement.dataset.js = "enabled";
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();
