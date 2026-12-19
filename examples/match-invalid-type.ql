set age = 18;

match (age) {
    case "hello" {
        emit("Invalid");
    }
    default {
        emit("Default");
    }
}
