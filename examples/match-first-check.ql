set value = 5;

match (value) {
    case 5 {
        emit("First Case");
    }
    case 5 {
        emit("Second Case");
    }
    default {
        emit("Default");
    }
}
