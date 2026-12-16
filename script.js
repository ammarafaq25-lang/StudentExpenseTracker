let income = 0;
let expense = 0;

function addTransaction() {


    let title = document.getElementById("title").value;
    let amount = Number(document.getElementById("amount").value);
    let type = document.getElementById("type").value;

    if (title == "" || amount <= 0 || !Number.isFinite(amount)) {
        alert("Please enter valid details");
        return;
    }

    if (type == "income") {
        income = income + amount;
    }
    else {
        expense = expense + amount;
    }

    let balance = income - expense;

    document.getElementById("income").innerHTML = "Rs. " + income;

    document.getElementById("expense").innerHTML = "Rs. " + expense;

    document.getElementById("balance").innerHTML = "Rs. " + balance;

    let list = document.getElementById("transactionList");

    let item = document.createElement("li");

    item.innerHTML = title + " - Rs. " + amount + " - " + type;

    list.appendChild(item);
    document.getElementById("title").value = "";
    document.getElementById("amount").value = "";

}