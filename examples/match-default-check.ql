set status = 99;

match (status) {
    case 1 {
        emit("One");
    }
    case 2 {
        emit("Two");
    }
    default {
        emit("Default Passed");
    }
}
