set status = 2;

match (status) {
    case 1 {
        emit("One");
    }
    case 2 {
        emit("Literal Two Passed");
    }
    default {
        emit("Default Passed");
    }
}
